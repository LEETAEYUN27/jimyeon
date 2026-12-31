// 영상과 그림에 쓸 「3주 전에 보낸 지면」 예시를 그 주 실제 측정으로 만듭니다
const fs = require('node:fs'),
  path = require('node:path'),
  dir = path.join(__dirname, '../data/weeks');
module.exports = async (s = 'esquirekorea.co.kr', k = '2026-12-06') => {
  const { assemble } = await import('../src/model.mjs'),
    weeks = {};
  for (const f of fs.readdirSync(dir))
    if (f.slice(0, 10) <= k) weeks[f.slice(0, 10)] = JSON.parse(fs.readFileSync(path.join(dir, f)));
  const D = assemble(weeks);
  return {
    s,
    k,
    y: 'banner',
    b: '성수동 커피집',
    l: '아침 7시에 엽니다',
    g: '',
    c: '',
    m: 4,
    v: 300000,
    e: '',
    p: D.sellers[s].pages.slice(0, 4).map((p) => ({
      u: p.u,
      t: p.t,
      n: p.n,
      w: p.w,
      f: p.f,
      c: p.c,
      cn: D.cats[p.c].name,
      s,
      o: D.odds(p)?.rate ?? null,
      of: D.cats[p.c].pages.length,
      r: 1,
    })),
  };
};
