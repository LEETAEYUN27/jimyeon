import { isBlog, sellerOf } from '../public/app/seller.js';
// 지면을 팔 수 있는 곳만 남깁니다. 쇼핑몰, 지도, 공공기관, 백과사전은 뺍니다.
export const SELL = new Set(['media', 'portal', 'other', null, undefined]);
// 다른 사람의 글을 옮겨 싣거나 검색 결과를 보여 주는 곳은 그 글의 주인이 아니어서 지면으로 세지 않습니다.
const RELAY =
  /(^|\.)(genrank\.com|google\.[a-z.]+|daum\.net|nate\.com|naver\.com|msn\.com|yahoo\.com|youtube\.com|go\.kr|korea\.kr|visitseoul\.net)$/;
const PRESS = /news|ilbo|times|press|journal|magazine|today|daily|economy|wikitree/;
export function kindOf(s, k) {
  if (isBlog(s)) return 'blog';
  if (k === 'blog' || RELAY.test(s)) return null;
  return k === 'media' || PRESS.test(s) ? 'media' : 'site';
}

// 인물, 작품, 도시처럼 광고를 살 수 없는 이름은 제안서의 받는 브랜드에서 뺍니다. 병원 광고는 심의가 따로 있어 뺍니다.
const BRANDS =
  /^(products|services|software)-|^places-(golf|workspaces|cafes|study|accommodations|dining|campsites|entertainment)/;
export const hasBuyers = (k) => BRANDS.test(k);

export function slim(res) {
  const pages = [];
  for (const d of res.domains || []) {
    if (!SELL.has(d.type)) continue;
    for (const u of d.urls || []) {
      const s = sellerOf(u.url);
      if (s)
        pages.push({
          s,
          u: u.url,
          t: u.title || '',
          n: u.responses,
          k: d.type === 'media' ? 'media' : d.type === 'portal' ? 'blog' : 'site',
        });
    }
  }
  return { name: res.category?.name_ko, answers: (res.answers || []).reduce((a, x) => a + (x.answers || 0), 0), pages };
}
const prevWeek = (w) => new Date(Date.parse(w + 'T00:00:00Z') - 7 * 864e5).toISOString().slice(0, 10);

// weeks: { '2026-12-20': { cats: { key: slim } } } → 지면 주인별, 분야별 묶음
export function assemble(weeks, ranks = {}) {
  const ws = Object.keys(weeks).sort(),
    last = ws.at(-1);
  if (!last) return null;
  for (const wk of Object.values(weeks))
    for (const c of Object.values(wk.cats))
      c.pages = c.pages.flatMap((p) => {
        const s = sellerOf(p.u),
          k = s && kindOf(s, p.k);
        return k ? [{ ...p, s, k }] : [];
      });
  // 지난 주와 이번 주가 글자 하나 다르지 않은 분야는 그 주에 재지 않은 분야입니다(API가 이번 주 자료를 대신 줍니다). 지난 주 쪽을 뺍니다.
  const sig = (c) => JSON.stringify(c.pages.map((p) => [p.u, p.n]));
  for (let i = 0; i < ws.length - 1; i++)
    for (const [k, c] of Object.entries(weeks[ws[i]].cats)) {
      const x = weeks[ws[i + 1]].cats[k];
      if (c.pages.length > 9 && x && sig(c) === sig(x)) c.same = true;
    }
  for (const w of ws)
    for (const [k, c] of Object.entries(weeks[w].cats))
      if (c.same || (w !== last && !c.pages.length && !c.answers)) delete weeks[w].cats[k];
  const seen = {};
  for (const w of ws) {
    seen[w] = {};
    for (const [k, c] of Object.entries(weeks[w].cats)) seen[w][k] = new Set(c.pages.map((p) => p.u));
  }
  const run = (k, u, from = last) => {
    let n = 0;
    for (let w = from; seen[w]?.[k]?.has(u); w = prevWeek(w)) n++;
    return n;
  };
  const sellers = {},
    cats = {};
  for (const [k, c] of Object.entries(weeks[last].cats)) {
    const pages = c.pages
      .map((p) => ({ ...p, c: k, w: run(k, p.u), f: !!seen[prevWeek(last)]?.[k] }))
      .sort((a, b) => b.w - a.w || b.n - a.n);
    cats[k] = { key: k, name: c.name, answers: c.answers, pages, buyers: hasBuyers(k) ? ranks[k] || [] : [] };
    for (const p of pages) {
      const s = (sellers[p.s] ??= { id: p.s, k: p.k, pages: [] });
      s.pages.push(p);
    }
  }
  for (const s of Object.values(sellers)) {
    s.pages.sort((a, b) => b.w - a.w || b.n - a.n);
    s.n = s.pages.reduce((a, p) => a + p.n, 0);
    s.w = Math.max(...s.pages.map((p) => p.w));
    s.f = s.pages.every((p) => p.f);
    s.l = s.pages.filter((p) => p.w > 1 && p.w === s.w).length;
  }
  // 지난주 인용된 글 가운데 이번 주에도 남은 글
  const p = prevWeek(last),
    was = new Set(),
    now = new Set();
  let stay = 0;
  if (seen[p])
    for (const [k, set] of Object.entries(seen[p])) {
      if (!seen[last][k]) continue;
      set.forEach((u) => was.add(u));
      seen[last][k].forEach((u) => now.add(u));
    }
  for (const u of was) if (now.has(u)) stay++;
  // 지난주에 몇 주째였고 몇 번 인용됐느냐에 따라, 이번 주에도 인용된 비율이 얼마나 달랐는지
  const cell = {},
    add = (key, ok) => {
      const c = (cell[key] ??= { was: 0, stay: 0 });
      c.was++;
      if (ok) c.stay++;
    },
    gone = {};
  for (const [k, c] of Object.entries(weeks[p]?.cats || {})) {
    if (!seen[last][k]) continue;
    for (const g of c.pages) {
      const ok = now.has(g.u),
        known = !!seen[prevWeek(p)]?.[k],
        n = Math.min(g.n, 3);
      if (known) {
        const w = Math.min(run(k, g.u, p), 3);
        add(`w${w}`, ok);
        add(`w${w}n${n}`, ok);
      }
      add(`n${n}`, ok);
      if (g.t) add(/비교/.test(g.t) ? 't1' : 't0', ok);
      if (!ok && !(gone[g.s] ??= []).some((x) => x.u === g.u)) gone[g.s].push({ u: g.u, t: g.t, n: g.n, c: k });
    }
  }
  for (const c of Object.values(cell)) c.rate = c.was < 30 ? null : Math.round((c.stay / c.was) * 100); // 30편이 안 되면 비율을 말하지 않습니다
  const odds = (g) => {
    const n = Math.min(g.n, 3),
      w = Math.min(g.w, 3),
      c = [g.f && cell[`w${w}n${n}`], cell[`n${n}`]].find((x) => x && x.rate != null);
    return c ? { rate: c.rate, was: c.was } : null;
  };
  for (const s of Object.values(sellers)) {
    s.gone = (gone[s.id] || []).sort((a, b) => b.n - a.n);
    s.fresh = new Set(s.pages.filter((g) => g.f && !was.has(g.u)).map((g) => g.u)).size;
  }
  // 글 하나의 주별 인용 횟수. 그 주에 재지 않은 분야는 null, 쟀지만 자료에 없으면 0
  const past = {};
  ws.forEach((w, i) => {
    for (const [k, c] of Object.entries(weeks[w].cats)) {
      const t = (past[k] ??= { on: ws.map(() => false), u: {} });
      t.on[i] = true;
      for (const g of c.pages) (t.u[g.u] ??= [])[i] = Math.max(t.u[g.u][i] || 0, g.n);
    }
  });
  for (const t of Object.values(past))
    for (const u of Object.keys(t.u)) t.u[u] = t.on.map((on, i) => (on ? t.u[u][i] || 0 : null));
  return { past, week: last, weeks: ws, sellers, cats, was: was.size, stay, cell, odds };
}
