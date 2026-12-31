// GenRank.com API → data/weeks/{측정 주}.json, data/ranks.json
// 하루 한도 안에서 나눠 받습니다. 다시 돌리면 못 받은 분야부터 이어 받습니다. 키는 GENRANK_API_KEY 환경 변수로만 읽습니다.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { slim } from './model.mjs';
const BASE = 'https://www.genrank.com/api/v2',
  KEY = process.env.GENRANK_API_KEY;
const PER_MIN = +(process.env.PER_MIN || 10),
  BACK = +(process.env.WEEKS_BACK || 3);
let budget = +(process.env.BUDGET || 90);
if (!KEY) {
  console.error('GENRANK_API_KEY 가 없습니다.');
  process.exit(1);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  json = (f) =>
    readFile(f, 'utf8')
      .then(JSON.parse)
      .catch(() => null);
class Spent extends Error {}
async function get(path) {
  for (let i = 0; i < 4; i++) {
    if (budget-- <= 0) throw new Spent();
    await wait(60500 / PER_MIN);
    const r = await fetch(BASE + path, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(30000) }).catch(
      () => null,
    );
    if (r?.status === 200) return r.json();
    if (r && [400, 404, 410].includes(r.status)) return null;
    if (r && [401, 403].includes(r.status)) throw new Error(`키를 확인해 주세요 (${r.status})`);
    const s = +(r?.headers.get('retry-after') || 10 * (i + 1));
    if (s > 180) throw new Spent();
    await wait(s * 1000);
  }
  return null;
}
await mkdir('data/weeks', { recursive: true });
try {
  const cats = [];
  for (let o = 0; ; o += 200) {
    const r = await get(`/categories?language=ko&limit=200&offset=${o}`);
    if (!r?.categories?.length) break;
    cats.push(...r.categories);
    if (cats.length >= r.total) break;
  }
  const parents = new Set(cats.map((c) => c.parent_key)),
    leaves = cats.filter((c) => !parents.has(c.key) && c.questions > 0);
  if (!leaves.length) throw new Error('분야 목록을 받지 못했습니다.');
  const first = await get(`/categories/${leaves[0].key}/citations?language=ko&limit=50&urls=10`);
  if (!first?.week_start) throw new Error('측정 주를 읽지 못했습니다.');
  const targets = [first.week_start, ...(first.weeks || []).filter((w) => w < first.week_start).slice(0, BACK)];
  for (const [i, w] of targets.entries()) {
    const f = `data/weeks/${w}.json`,
      d = (await json(f)) || { week: w, cats: {} };
    try {
      for (const c of leaves) {
        if (d.cats[c.key]) continue;
        const r = await get(`/categories/${c.key}/citations?language=ko&limit=50&urls=10&week=${w}`); // 새로 생긴 분야는 지난 주를 달라고 해도 이번 주 자료가 옵니다. 그대로 두면 한 주도 안 빠진 글로 잘못 셉니다.
        d.cats[c.key] =
          r && (!r.week_start || r.week_start === w)
            ? { ...slim(r), name: c.name_ko }
            : { name: c.name_ko, answers: 0, pages: [] };
      }
    } finally {
      await writeFile(f, JSON.stringify(d));
      console.log(`${w}: ${Object.keys(d.cats).length}/${leaves.length} 분야`);
    }
    if (i) continue;
    const rk = await json('data/ranks.json'),
      ranks = rk?.week === w ? rk : { week: w, cats: {} };
    try {
      for (const c of leaves) {
        if (ranks.cats[c.key] || !d.cats[c.key].pages.length) continue;
        const r = await get(`/categories/${c.key}/rankings?language=ko&limit=20`);
        ranks.cats[c.key] = (r?.rankings || []).map((e) => ({ r: e.rank, name: e.name, slug: e.slug }));
      }
    } finally {
      await writeFile('data/ranks.json', JSON.stringify(ranks));
    }
  }
} catch (e) {
  if (!(e instanceof Spent)) throw e;
  console.log('오늘 몫의 호출을 다 썼습니다. 다음 실행에서 이어 받습니다.');
}
