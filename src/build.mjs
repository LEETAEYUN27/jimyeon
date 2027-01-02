import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { assemble, hasBuyers } from './model.mjs';
import { market } from './market.mjs';
import { fileOf } from '../public/js/seller.js';
import { paper, esc, day, trail, fate } from '../public/js/paper.js';
const SITE = (process.env.SITE_URL || 'https://leetaeyun27.github.io/jimyeon').replace(/\/$/, ''),
  BASE = new URL(SITE).pathname.replace(/\/$/, '');
const REPO = process.env.REPO_URL || 'https://github.com/LEETAEYUN27/jimyeon',
  GR = 'https://www.genrank.com/ko-kr',
  NAME = '인용 지면 장터';
const json = (f) =>
  readFile(f, 'utf8')
    .then(JSON.parse)
    .catch(() => null);
const KIND = { media: '언론', blog: '블로그', site: '독립 사이트' };
const SAMPLE = process.env.SAMPLE === '1';
let weeks = {},
  ranks = {};
if (SAMPLE) ({ weeks, ranks } = await import('../test/sample.mjs'));
else {
  for (const f of await readdir('data/weeks').catch(() => []))
    if (/^\d{4}-\d\d-\d\d\.json$/.test(f)) weeks[f.slice(0, 10)] = await json(`data/weeks/${f}`);
  ranks = (await json('data/ranks.json'))?.cats || {};
}
const D = assemble(weeks, ranks),
  paths = [];
const src = (k, name) =>
  `<p class="src">출처: <a href="${GR}/c/${encodeURIComponent(k)}">GenRank.com ${esc(name)}</a>, ${day(D.week)} 측정</p>`;
async function page(path, { title, desc, body, js = '', thin = false }) {
  if (!thin) paths.push(path);
  await mkdir('dist' + path, { recursive: true });
  const url = SITE + encodeURI(path);
  await writeFile(
    `dist${path}index.html`,
    `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/img/og.png"><meta name="twitter:card" content="summary_large_image">${SAMPLE || thin ? '<meta name="robots" content="noindex">' : ''}
<link rel="icon" href="${BASE}/img/icon.svg"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Gothic+A1:wght@400;600;800&display=swap"><link rel="stylesheet" href="${BASE}/css/style.css"></head>
<body data-base="${BASE}">${SAMPLE ? '<p class="sample">화면 시험용으로 지어낸 자료입니다. 실제 매체와 수치가 아닙니다.</p>' : ''}
<header><a class="name" href="${BASE}/">${NAME}</a><nav><a href="${BASE}/">지면 짜기</a><a href="${BASE}/c/">분야별 지면</a><a href="${BASE}/how/">세는 법</a></nav></header>
<p id="notice" role="status" hidden${D ? ` data-week="${D.week}"` : ''}></p>
<noscript><p class="empty">자바스크립트가 꺼져 있어 광고를 앉힐 수 없습니다. 지면과 기록은 그대로 읽을 수 있습니다.</p></noscript>
${body}
<footer><p>출처: <a href="${GR}">GenRank.com</a>. 인용 횟수는 AI가 답의 근거로 주소를 적은 횟수입니다. 글의 품질이나 광고 효과를 뜻하지 않습니다.</p><p><a href="${BASE}/demo/">시연 영상</a> <a href="${REPO}">코드</a></p></footer>${[
      'load.js',
      ...js.split(' '),
    ]
      .filter(Boolean)
      .map((j) => `<script type="module" src="${BASE}/js/${j}"></script>`)
      .join('')}</body></html>\n`,
  );
}
const link = (s) => `${BASE}/s/${encodeURIComponent(fileOf(s))}/`;
const weeksMark = (n, known) =>
  n < 2 && !known
    ? ''
    : `<span class="wk" aria-label="${n}주 연속 인용">${Array.from({ length: Math.min(D.weeks.length, 8) }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}<b>${n > 1 ? `${n}주째` : '이번 주'}</b></span>`;
// 분야마다 블로그와 언론 가운데 어느 쪽 글이 더 많이 인용됐는지. 둘을 합쳐 10회가 안 되는 분야는 뺍니다.
const duel = D
  ? Object.values(D.cats)
      .map((c) => {
        const n = (k) => c.pages.filter((p) => p.k === k).reduce((a, p) => a + p.n, 0);
        return { key: c.key, name: c.name, b: n('blog'), m: n('media') };
      })
      .filter((c) => c.b + c.m >= 10)
      .sort((a, b) => (b.b - b.m) / (b.b + b.m) - (a.b - a.m) / (a.b + a.m) || b.b - a.b)
  : [];
const named = (p) => p.t && !/^[\w.-]+\.[a-z]{2,}$/i.test(p.t);
const titleOf = (p) => (named(p) ? p.t : `제목을 받지 못한 글 (${decodeURI(new URL(p.u).pathname).slice(-40)})`);
const odds = (p) => {
  const o = D.odds(p);
  return o ? `<span class="odds">다음 주에도 남은 비율 <b>${o.rate}%</b></span>` : '';
};
const row = (p, cat) =>
  `<li><div><a class="t" href="${esc(p.u)}" rel="nofollow noopener">${esc(titleOf(p))}</a><span>${cat ? `<a href="${BASE}/c/${encodeURIComponent(p.c)}/">${esc(D.cats[p.c].name)}</a> <a href="${GR}/c/${encodeURIComponent(p.c)}">GenRank.com 자료</a>` : `<a href="${link(p.s)}">${esc(p.s)}</a> ${KIND[p.k]}`}</span></div><div class="nums"><b>${p.n}회</b>${weeksMark(p.w, p.f)}${odds(p)}</div></li>`;

await rm('dist', { recursive: true, force: true });
await mkdir('dist/d', { recursive: true });
await cp('public', 'dist', { recursive: true });
await writeFile('dist/.nojekyll', '');
const none = `<p class="empty">아직 받아 둔 측정값이 없습니다. <a href="${GR}/sources">GenRank.com의 출처 목록</a>에서 이번 주 인용을 먼저 볼 수 있습니다.</p>`;
const all = D ? Object.values(D.sellers) : [],
  cats = D ? Object.values(D.cats).filter((c) => c.pages.some((p) => p.k !== 'site')) : [];
const rate = D?.was ? Math.round((D.stay / D.was) * 100) : null;
// 첫 화면의 발견: 오래 버틴 글일수록 다음 주에도 남는다
const steps = [
    ['w1', '처음 인용된 글'],
    ['w2', '2주째 인용된 글'],
    ['w3', '3주 이상 인용된 글'],
  ].map(([k, t]) => ({ t, ...D?.cell[k] })),
  told = steps.every((x) => x.rate != null);
const win = duel.filter((c) => c.b > c.m).length,
  tie = duel.filter((c) => c.b === c.m).length,
  lost = duel.length - win - tie,
  line = (c) =>
    `<li><a href="${BASE}/c/${encodeURIComponent(c.key)}/">${esc(c.name)}</a><span>블로그 ${c.b}회, 언론 ${c.m}회</span></li>`;
// AI가 글을 가져다 쓴 곳이 몇 곳이고, 그중 글 한 편으로 올라온 블로그가 얼마나 되는지
const owners = (k) => all.filter((s) => s.k === k),
  blogs = owners('blog'),
  single = blogs.filter((s) => s.pages.length === 1).length,
  press = owners('media').length;
const versus =
  duel.length < 50
    ? ''
    : `<section class="duel"><h2>${win > lost ? `AI가 인용한 블로그 ${blogs.length.toLocaleString()}곳, <span class="nb">${Math.round((single / blogs.length) * 100)}%는</span> 글 한 편으로 올라왔습니다` : 'AI가 인용한 기사와 블로그'}</h2><p>유명한 블로그가 아니어도 AI 답에 오릅니다. 같은 주에 인용된 언론사는 ${press.toLocaleString()}곳이었습니다. 언론과 블로그 글이 합쳐서 10회 이상 인용된 분야 ${duel.length}곳을 견줬습니다. <b>${win}곳에서 블로그 글이 기사보다 많이 인용됐습니다.</b> 큰 언론사가 아니어도 팔 지면이 있습니다.</p><div class="grain" role="img" aria-label="분야 ${duel.length}곳 가운데 블로그가 앞선 곳 ${win}, 언론이 앞선 곳 ${lost}, 같은 곳 ${tie}">${duel.map((c) => `<i${c.b > c.m ? ' class="b"' : c.b < c.m ? ' class="m"' : ''}></i>`).join('')}</div><p class="key"><i class="b"></i>블로그가 앞선 분야 ${win} <i class="m"></i>언론이 앞선 분야 ${lost} <i></i>같음 ${tie}</p><div class="two"><ul>${[
        ...duel,
      ]
        .sort((a, b) => b.b - b.m - a.b + a.m)
        .slice(0, 3)
        .map(line)
        .join('')}</ul><ul>${duel
        .filter((c) => c.name !== '브랜드')
        .sort((a, b) => b.m - b.b - a.m + a.b)
        .slice(0, 3)
        .map(line)
        .join(
          '',
        )}</ul></div><p class="src">분야마다 많이 인용된 사이트 50곳, 사이트마다 글 10편까지 받은 자료로 셌습니다. 회사가 운영하는 블로그도 들어 있고, 포털에 옮겨 실린 기사는 뺐습니다. 출처: <a href="${GR}/sources">GenRank.com</a>, ${day(D.week)} 측정</p></section>`;
const finding = !told
  ? rate == null
    ? ''
    : `<section class="fact"><h2>지난주 인용된 글 ${D.was.toLocaleString()}편 가운데 ${rate}%만 이번 주에도 인용됐습니다</h2></section>`
  : `<section class="fact"><h2>${steps[2].rate > steps[0].rate ? '3주를 버틴 글이 팔 만한 지면입니다' : '지난주 글이 이번 주에도 남은 비율'}</h2><p>지난주 AI가 인용한 글 ${D.was.toLocaleString()}편을 이번 주에 다시 찾아봤습니다. 남은 글은 ${rate}%였고, 얼마나 버텨 온 글이냐에 따라 이렇게 갈렸습니다.</p><ol class="cols">${steps.map((x) => `<li><i style="height:${Math.round((x.rate / Math.max(...steps.map((y) => y.rate))) * 100)}%"></i><b>${x.rate}%</b><span>${x.t}<br>${x.was.toLocaleString()}편 가운데 ${x.stay.toLocaleString()}편</span></li>`).join('')}</ol>${D.cell.n1?.rate != null && D.cell.n3?.rate != null ? `<p>한 주에 세 번 이상 인용된 글은 ${D.cell.n3.rate}%가 남았고, 한 번 인용된 글은 ${D.cell.n1.rate}%가 남았습니다.${D.cell.t1?.rate > D.cell.t0?.rate ? ` 제목에 「비교」가 든 글은 ${D.cell.t1.rate}%, 들지 않은 글은 ${D.cell.t0.rate}%입니다.` : ''} 내 글이 어디에 드는지는 주소를 넣으면 글마다 나옵니다.</p>` : ''}<p class="src">출처: <a href="${GR}/sources">GenRank.com</a>, ${day(D.week)} 측정. <a href="${BASE}/how/">세는 법</a></p></section>`;
// 이번 호: 광고주가 있는 분야에서 가장 오래, 많이 인용된 글로 여러 매체를 섞어 한 면을 짭니다
const slim = (p, X) => ({
  u: p.u,
  t: titleOf(p),
  n: p.n,
  w: p.w,
  f: p.f,
  c: p.c,
  cn: X.cats[p.c].name,
  s: p.s,
  o: X.odds(p)?.rate ?? null,
  of: X.cats[p.c].pages.length,
  r: 1 + X.cats[p.c].pages.filter((q) => q !== p && q.n >= p.n).length,
});
const front = (X) => {
  const used = new Set(),
    out = [];
  for (const p of Object.values(X.cats)
    .filter((c) => hasBuyers(c.key))
    .flatMap((c) => c.pages)
    .filter((p) => p.k !== 'site' && named(p) && p.t.length > 9 && p.t.length < 34)
    .sort((a, b) => b.w - a.w || b.n - a.n)) {
    if (used.has(p.s) || used.has(p.c)) continue;
    used.add(p.s).add(p.c);
    out.push(slim(p, X));
    if (out.length === 4) break;
  }
  return out;
};
const issue = D && {
  s: `${+D.week.slice(5, 7)}월 ${+D.week.slice(8)}일 호`,
  k: D.week,
  p: front(D),
  mix: true,
  y: 'banner',
  b: '',
  l: '',
};
if (issue?.p.length)
  issue.buyers = (D.cats[issue.p[0].c].buyers || [])
    .filter((b) => b.r > 3)
    .slice(0, 8)
    .map((b) => ({ name: b.name, slug: b.slug, c: issue.p[0].cn }));
// 지난 호가 그 뒤로 어떻게 됐는지: 보낸 지면도 똑같이 매주 이어집니다
const issueOf = (w) => {
  const X = assemble(structuredClone(Object.fromEntries(Object.entries(weeks).filter(([k]) => k <= w))), ranks);
  return X ? front(X) : [];
};
const rowsOf = (ps) =>
  ps.map((p) => ({
    t: p.t,
    u: p.u,
    h: D.past[p.c]?.u[p.u] || D.past[p.c]?.on.map((x) => (x ? 0 : null)) || D.weeks.map(() => null),
  }));
const old = D && D.weeks.slice(-4)[0],
  oldRows = old && old !== D.week ? rowsOf(issueOf(old)) : [];
const after = oldRows.length
  ? `<section class="after"><h2>보낸 뒤에도 지면은 매주 이어집니다</h2><p>${+old.slice(5, 7)}월 ${+old.slice(8)}일에 가장 오래, 많이 인용된 글로 짠 지면을 지금 다시 펴 봤습니다. ${fate(oldRows)} 보낸 링크를 다시 열면 이렇게 주마다 칸이 늘고, 광고 기간 동안 브랜드에 보낼 소식이 됩니다.</p>${trail(oldRows, D.weeks, old)}<p class="src">숫자는 그 주에 AI가 답의 근거로 적은 횟수, 빗금은 자료에 없던 주입니다. 출처: <a href="${GR}/sources">GenRank.com</a>, ${day(D.week)} 측정</p></section>`
  : '';
// 브랜드마다 한 쪽: 그 브랜드의 분야에서 AI가 읽은 글로 짠 지면
const brands = new Map();
if (D)
  for (const c of cats) {
    if (!hasBuyers(c.key)) continue;
    const ps = [],
      used = new Set();
    for (const p of c.pages)
      if (p.k !== 'site' && named(p) && !used.has(p.s)) {
        used.add(p.s);
        ps.push(p);
      }
    if (ps.length < 2) continue;
    for (const b of c.buyers)
      if (
        b.r > 3 &&
        b.r <= 10 &&
        b.slug &&
        !/[/\\?#%]/.test(b.slug) &&
        b.slug.length < 60 &&
        (!brands.has(b.slug) || brands.get(b.slug).r > b.r)
      )
        brands.set(b.slug, { ...b, cat: c, ps });
  }
const bl = (b) => `${BASE}/b/${encodeURIComponent(b.slug)}/`;
const iga = (t) => {
  const c = t.charCodeAt(t.length - 1) - 44032;
  return c >= 0 && c < 11172 ? t + (c % 28 ? '이' : '가') : `${t} 광고가`;
};
await page('/', {
  title: `${NAME} - 내 글 옆에 광고를 앉혀 보내기`,
  desc: 'AI가 인용한 내 글로 신문 한 면을 짜고, 빈 광고 자리에 브랜드를 앉혀 그대로 보냅니다. 언론사와 블로그 주소를 넣으면 됩니다.',
  js: 'find.js offer.js',
  body: `<main><section class="hero"><div id="ledger" hidden></div><div class="say"><h1>AI가 인용한 내 글,<br>그 옆자리를 팝니다</h1><p class="when">광고 영업 메일을 쓰기 전에 여세요. 브랜드 이름을 적고 가게를 휴대폰으로 비추면 광고가 움직이는 신문 한 면이 되고, 그 지면을 그대로 보냅니다.</p></div><div class="mine"><form id="find"><label for="q">내 글로 신문 짜기</label><div><input id="q" name="q" placeholder="blog.naver.com/내아이디" autocapitalize="off" autocomplete="url" spellcheck="false" required><button>지면 짜기</button></div><p id="msg" role="status">언론사나 블로그 주소를 넣으세요.</p></form><div id="mine" hidden></div></div>${issue?.p.length ? `<div class="press"><div id="front">${paper(issue)}</div><script type="application/json" id="front-data">${JSON.stringify(issue).replace(/</g, '\\u003c')}</script></div>` : ''}</section>
${
  D
    ? `${versus}${market(D, { named, link, brandLink: bl, brands, base: BASE, genrank: GR })}${after}${finding}<p class="issues">${D.weeks
        .slice(0, -1)
        .reverse()
        .slice(0, 4)
        .map((w) => `<a href="${BASE}/w/${w}/">${+w.slice(5, 7)}월 ${+w.slice(8)}일 호</a>`)
        .join(' ')}</p><p class="src">출처: <a href="${GR}/sources">GenRank.com</a>, ${day(D.week)} 측정</p>`
    : none
}</main>`,
});

if (D) {
  await mkdir('dist/d/t', { recursive: true });
  for (const [k, t] of Object.entries(D.past))
    await writeFile(`dist/d/t/${k}.json`, JSON.stringify({ weeks: D.weeks, on: t.on, u: t.u }));
  for (const b of brands.values()) {
    const p = b.ps.slice(0, 4).map((p) => slim(p, D)),
      o = {
        s: b.cat.name,
        k: D.week,
        p,
        mix: true,
        y: 'banner',
        b: '',
        l: '',
        hint: b.name.slice(0, 16),
        buyers: [{ name: b.name, slug: b.slug, c: b.cat.name }],
      };
    await page(`/b/${b.slug}/`, {
      title: `${b.name} 광고를 낼 만한 지면 - ${b.cat.name}`,
      desc: `AI가 ${b.cat.name} 질문에 답하며 인용한 매체 ${b.ps.length}곳의 글로 짠 지면입니다. ${b.name} 광고를 앉혀 보고 문의할 매체를 고르세요.`,
      js: 'offer.js',
      body: `<main><h1 class="small">${esc(iga(b.name))} 들어갈 지면</h1><p class="sum">AI가 「${esc(b.cat.name)}」 질문에 답할 때 근거로 적은 글입니다. <a href="${GR}/e/${encodeURIComponent(b.slug)}">GenRank.com ${esc(b.name)}</a> 순위는 이 분야 ${b.r}위입니다. 광고를 앉혀 보고, 아래에서 문의할 매체를 고르세요.</p><div class="press"><div id="front">${paper(o, true)}</div><script type="application/json" id="front-data">${JSON.stringify(o).replace(/</g, '\\u003c')}</script></div><h2 class="pick">문의할 매체</h2><ul class="slots">${b.ps
        .slice(0, 12)
        .map((p) => row(p, false))
        .join(
          '',
        )}</ul>${src(b.cat.key, b.cat.name)}<p class="src">자료로 짠 시안입니다. ${esc(b.name)}에서 의뢰하거나 실은 광고가 아닙니다.</p></main>`,
    });
  }
  for (const s of all) {
    const cs = [...new Set(s.pages.map((p) => p.c))];
    await writeFile(
      `dist/d/${fileOf(s.id)}.json`,
      JSON.stringify({
        id: s.id,
        week: D.week,
        pages: s.pages.map((p) => slim(p, D)),
        fresh: s.fresh,
        gone: s.gone.length,
        buyers: Object.fromEntries(cs.map((k) => [k, D.cats[k].buyers.filter((b) => b.r > 3).slice(0, 12)])),
      }),
    );
    await page(`/s/${fileOf(s.id)}/`, {
      title: `${s.id} - AI가 인용한 글 ${s.pages.length}편`,
      desc: `${s.id}의 글 ${s.pages.length}편이 ${day(D.week)} 측정에서 AI 답에 ${s.n}회 인용됐습니다. 그 글로 짠 지면에 광고를 앉혀 보세요.`,
      js: 'offer.js',
      thin: s.k === 'site' || (s.pages.length < 2 && s.w < 2), // 글 한 편뿐인 곳과 기업 누리집이 섞인 사이트는 검색에 올리지 않습니다
      body: `<main data-seller="${esc(fileOf(s.id))}"><h1 class="small">${esc(s.id)}</h1><p class="sum">이번 주 AI 답이 이곳의 글 ${s.pages.length}편을 ${s.n}회 인용했습니다. 그 글로 지면을 짰습니다. 빈 광고 자리에 브랜드 이름을 적어 보세요.</p><div id="page">${paper({ s: s.id, k: D.week, p: s.pages.slice(0, 4).map((p) => slim(p, D)), y: 'banner' })}</div><div id="maker"><noscript>광고를 앉히려면 자바스크립트가 필요합니다.</noscript></div><h2 class="pick">지면에 실을 글 고르기</h2>${D.was ? `<p class="move"><b>지난주와 견주면</b> 새로 인용된 글 ${s.fresh}편, 빠진 글 ${s.gone.length}편입니다. <a href="${BASE}/how/#next">남은 비율은 이렇게 셉니다</a></p>` : ''}<ul class="slots" id="slots">${s.pages.map((p) => row(p, true)).join('')}</ul>${
        s.gone.length
          ? `<details class="gone"><summary>이번 주에 빠진 글 ${s.gone.length}편 보기</summary><ul>${s.gone
              .slice(0, 30)
              .map(
                (g) =>
                  `<li><a href="${esc(g.u)}" rel="nofollow noopener">${esc(titleOf(g))}</a> ${esc(D.cats[g.c].name)}, 지난주 ${g.n}회</li>`,
              )
              .join('')}</ul></details>`
          : ''
      }${cs
        .slice(0, 6)
        .map((k) => src(k, D.cats[k].name))
        .join('')}</main>`,
    });
  }
  await page('/c/', {
    title: `분야별 인용 지면 - ${NAME}`,
    desc: `AI가 근거로 인용한 언론과 블로그 글을 ${cats.length}개 분야로 나눠 봅니다.`,
    body: `<main><h1 class="small">분야별 지면</h1><p class="sum">광고주라면 분야를 골라, AI가 이미 읽고 있는 글을 찾고, 그 매체의 지면에 내 광고를 앉혀 보세요.</p><ul class="cats">${cats.map((c) => `<li><a href="${BASE}/c/${encodeURIComponent(c.key)}/">${esc(c.name)}</a> ${c.pages.filter((p) => p.k !== 'site').length}편</li>`).join('')}</ul><p class="src">출처: <a href="${GR}">GenRank.com</a>, ${day(D.week)} 측정</p></main>`,
  });
  for (const c of cats) {
    const ps = c.pages.filter((p) => p.k !== 'site');
    await page(`/c/${c.key}/`, {
      title: `${c.name}: AI가 인용한 지면 ${ps.length}편`,
      desc: `${c.name} 질문에 AI가 답하며 인용한 언론·블로그 글 ${ps.length}편과 연속 인용 주 수.`,
      body: `<main><h1 class="small">${esc(c.name)}</h1><p class="sum">이 분야 질문에 답할 때 AI가 근거로 적은 언론과 블로그 글입니다.</p><ul class="slots">${ps.map((p) => row(p, false)).join('')}</ul>${((l) => (l.length ? `<h2 class="pick">이 분야에서 광고를 낼 만한 곳</h2><p class="names">${l.map((b) => `<a href="${bl(b)}">${esc(b.name)}</a>`).join(' ')}</p>` : ''))([...brands.values()].filter((b) => b.cat === c))}${src(c.key, c.name)}</main>`,
    });
  }
}
if (D)
  for (const w of D.weeks.slice(0, -1)) {
    // 지난 호
    const p = issueOf(w);
    if (!p.length) continue;
    const rows = rowsOf(p);
    await page(`/w/${w}/`, {
      title: `${day(w)} 호 - ${NAME}`,
      desc: `${day(w)} 측정에서 AI가 오래 인용한 글로 짠 지면입니다. ${p[0].t}`,
      body: `<main><h1 class="small">지난 호</h1><p class="sum">${day(w)} 측정으로 짠 지면입니다. 그 주까지 가장 오래, 많이 인용된 글이 머리에 올랐습니다. <a href="${BASE}/">이번 호 보기</a></p>${paper({ s: `${+w.slice(5, 7)}월 ${+w.slice(8)}일 호`, k: w, p, mix: true, y: 'banner' })}<section class="after"><h2>이 지면은 그 뒤로</h2><p>${fate(rows)}</p>${trail(rows, D.weeks, w)}<p class="src">숫자는 그 주에 인용된 횟수, 빗금은 자료에 없던 주입니다. 출처: <a href="${GR}/sources">GenRank.com</a>, ${day(D.week)} 측정</p></section></main>`,
    });
  }
// 새 측정은 일요일에 시작하고 화요일이면 자료가 들어와 있어, 화요일 아침 알림을 달력에 넣게 합니다
await writeFile(
  'dist/next.ics',
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//jimyeon//KO',
    'BEGIN:VEVENT',
    'UID:weekly@jimyeon',
    'DTSTAMP:20261229T000000Z',
    'DTSTART;TZID=Asia/Seoul:20270105T100000',
    'DURATION:PT15M',
    'RRULE:FREQ=WEEKLY;BYDAY=TU',
    'SUMMARY:인용 지면 장터 새 호 확인',
    `DESCRIPTION:내 글이 이번 주에도 인용됐는지 보고 지면을 보냅니다. ${SITE}/`,
    `URL:${SITE}/`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:새 호',
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n'),
);
await page('/how/', {
  title: `세는 법 - ${NAME}`,
  desc: '인용 횟수와 연속 인용 주를 어떻게 세는지, 지면을 팔 때 지킬 것은 무엇인지 적었습니다.',
  body: `<main class="text"><h1 class="small">세는 법</h1><p>GenRank.com은 AI 서비스 여섯 곳에 매주 같은 질문을 하고, 답이 근거로 적은 주소를 공개합니다. 여기서는 그 가운데 언론, 블로그, 독립 사이트의 글만 모읍니다. 쇼핑몰, 지도, 공공기관, 백과사전은 뺐습니다. 포털이 옮겨 실은 기사는 원래 언론사를 알 수 없어 세지 않습니다.</p><h2>연속 인용</h2><p>같은 분야에서 같은 주소가 이번 주부터 거슬러 몇 주 내리 인용됐는지 셉니다. 한 주라도 빠지면 다시 1주부터입니다. 분야마다 많이 인용된 사이트 50곳, 사이트마다 글 10편까지만 받으므로 적게 인용된 글은 빠질 수 있습니다.</p><h2 id="next">다음 주에도 남은 비율</h2><p>지난주에 같은 조건이던 글들이 이번 주에도 인용됐는지 센 값입니다. 조건은 연속 인용 주(1주, 2주, 3주 이상)와 그 주 인용 횟수(1회, 2회, 3회 이상)입니다. 예를 들어 65%라고 적힌 글은, 지난주에 같은 조건이던 글 100편 가운데 65편쯤이 이번 주에도 인용됐다는 뜻입니다. 같은 조건의 글이 30편이 안 되면 적지 않습니다. 앞으로를 약속하는 값은 아닙니다.</p><p>빠진 글에는 실제로 인용이 끊긴 글과, 인용이 줄어 자료의 50곳, 10편 안에 들지 못한 글이 섞여 있습니다.</p><h2>지면을 팔 때</h2><p>돈을 받은 글과 배너에는 광고라고 적어야 합니다. 짜 드린 지면의 광고 자리에도 「광고」 표시가 늘 붙고, 시안이라는 문장은 지울 수 없습니다. 넣은 사진과 카메라로 찍은 장면은 이 기기 안에서 흑백 점으로 바꾸며 서버로 보내지 않습니다. 링크로 보낼 때만 그 점이 링크에 담깁니다. 보낸 지면 장부도 이 기기의 브라우저에만 남습니다. 이미 인용된 글의 내용을 돈을 받고 몰래 바꾸는 상품은 만들 수 없습니다. AI가 다음 주에도 인용한다는 보장은 없습니다.</p>${D ? `<p class="src">지금 자료: ${day(D.week)} 측정, 비교한 주 ${D.weeks.length}개. 출처: <a href="${GR}/sources">GenRank.com</a></p>` : none}</main>`,
});
await page('/demo/', {
  title: `시연 영상 - ${NAME}`,
  desc: '빈 광고 자리에 브랜드를 앉히고, 매체 주소로 지면을 짜서 보내기까지 보여 주는 영상입니다.',
  body: `<main><h1 class="small">시연 영상</h1><p class="sum">광고를 앉혀 지면을 보내기까지입니다. 소리는 없고 자막이 있습니다. 화면 속 지면은 예시이며 해당 매체가 보낸 것이 아닙니다.</p><video controls preload="metadata" playsinline poster="${BASE}/demo/poster.jpg" src="${BASE}/demo/demo.mp4"></video></main>`,
});
await page('/offer/', {
  title: `지면 제안서 - ${NAME}`,
  desc: 'AI가 인용한 글 옆에 광고를 앉혀 본 지면입니다.',
  js: 'offer.js',
  body: '<main id="view"><p>지면을 펴는 중입니다.</p><noscript>제안서를 보려면 자바스크립트가 필요합니다.</noscript></main>',
});
await writeFile(
  'dist/404.html',
  `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>없는 주소</title><link rel="stylesheet" href="${BASE}/css/style.css"><main><h1 class="small">없는 주소입니다</h1><p>이번 주 인용에서 빠진 곳일 수 있습니다. <a href="${BASE}/">내 글 찾기</a></p></main></html>`,
);
await writeFile(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths
    .filter((p) => p !== '/offer/')
    .map((p) => `<url><loc>${esc(SITE + encodeURI(p))}</loc></url>`)
    .join('')}</urlset>\n`,
);
console.log(`${paths.length}쪽, 지면 주인 ${all.length}곳`);
