import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { assemble } from './model.mjs';
import { fileOf } from '../public/js/seller.js';
const SITE = (process.env.SITE_URL || 'https://leetaeyun27.github.io/jimyeon').replace(/\/$/, ''), BASE = new URL(SITE).pathname.replace(/\/$/, '');
const REPO = process.env.REPO_URL || 'https://github.com/LEETAEYUN27/jimyeon', GR = 'https://www.genrank.com/ko-kr', NAME = '인용 지면 장터';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), json = f => readFile(f, 'utf8').then(JSON.parse).catch(() => null);
const day = w => { const [y, m, d] = w.split('-'); return `${y}년 ${+m}월 ${+d}일`; }, KIND = { media: '언론', blog: '블로그', site: '독립 사이트' };
const SAMPLE = process.env.SAMPLE === '1'; let weeks = {}, ranks = {};
if (SAMPLE) ({ weeks, ranks } = await import('../test/sample.mjs'));
else { for (const f of await readdir('data/weeks').catch(() => [])) if (/^\d{4}-\d\d-\d\d\.json$/.test(f)) weeks[f.slice(0, 10)] = await json(`data/weeks/${f}`); ranks = (await json('data/ranks.json'))?.cats || {}; }
const D = assemble(weeks, ranks), paths = [];
const src = (k, name) => `<p class="src">출처: <a href="${GR}/c/${encodeURIComponent(k)}">GenRank.com ${esc(name)}</a>, ${day(D.week)} 측정</p>`;
async function page(path, { title, desc, body, js = '', thin = false }) {
  if (!thin) paths.push(path); await mkdir('dist' + path, { recursive: true }); const url = SITE + encodeURI(path);
  await writeFile(`dist${path}index.html`, `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/img/og.png"><meta name="twitter:card" content="summary_large_image">${SAMPLE || thin ? '<meta name="robots" content="noindex">' : ''}
<link rel="icon" href="${BASE}/img/icon.svg"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Gothic+A1:wght@400;600;800&display=swap"><link rel="stylesheet" href="${BASE}/css/style.css"></head>
<body data-base="${BASE}">${SAMPLE ? '<p class="sample">화면 시험용으로 지어낸 자료입니다. 실제 매체와 수치가 아닙니다.</p>' : ''}
<header><a class="name" href="${BASE}/">${NAME}</a><nav><a href="${BASE}/">내 글 찾기</a><a href="${BASE}/c/">분야별 지면</a><a href="${BASE}/how/">세는 법</a></nav></header>
${body}
<footer><p>출처: <a href="${GR}">GenRank.com</a>. 인용 횟수는 AI가 답의 근거로 주소를 적은 횟수입니다. 글의 품질이나 광고 효과를 뜻하지 않습니다.</p><p><a href="${BASE}/demo/">시연 영상</a> <a href="${REPO}">코드</a></p></footer>${js ? `<script type="module" src="${BASE}/js/${js}"></script>` : ''}</body></html>\n`);
}
const link = s => `${BASE}/s/${encodeURIComponent(fileOf(s))}/`;
const weeksMark = (n, known) => n < 2 && !known ? '' : `<span class="wk" aria-label="${n}주 연속 인용">${Array.from({ length: Math.min(D.weeks.length, 8) }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}<b>${n > 1 ? `${n}주째` : '이번 주'}</b></span>`;
const named = p => p.t && !/^[\w.-]+\.[a-z]{2,}$/i.test(p.t);
const titleOf = p => named(p) ? p.t : `제목을 받지 못한 글 (${decodeURI(new URL(p.u).pathname).slice(-40)})`;
const odds = p => { const o = D.odds(p); return o ? `<span class="odds">다음 주에도 남은 비율 <b>${o.rate}%</b></span>` : ''; };
const row = (p, cat) => `<li><div><a class="t" href="${esc(p.u)}" rel="nofollow noopener">${esc(titleOf(p))}</a><span>${cat ? `<a href="${BASE}/c/${encodeURIComponent(p.c)}/">${esc(D.cats[p.c].name)}</a> <a href="${GR}/c/${encodeURIComponent(p.c)}">GenRank.com 자료</a>` : `<a href="${link(p.s)}">${esc(p.s)}</a> ${KIND[p.k]}`}</span></div><div class="nums"><b>${p.n}회</b>${weeksMark(p.w, p.f)}${odds(p)}</div></li>`;

await rm('dist', { recursive: true, force: true }); await mkdir('dist/d', { recursive: true }); await cp('public', 'dist', { recursive: true }); await writeFile('dist/.nojekyll', '');
const none = `<p class="empty">아직 받아 둔 측정값이 없습니다. <a href="${GR}/sources">GenRank.com의 출처 목록</a>에서 이번 주 인용을 먼저 볼 수 있습니다.</p>`;
const all = D ? Object.values(D.sellers) : [], cats = D ? Object.values(D.cats).filter(c => c.pages.some(p => p.k !== 'site')) : [];
const top = all.filter(s => s.k === 'media').sort((a, b) => b.w - a.w || b.l - a.l || b.n - a.n).slice(0, 10), blogs = all.filter(s => s.k === 'blog').sort((a, b) => b.w - a.w || b.l - a.l || b.n - a.n).slice(0, 10);
const rate = D?.was ? Math.round(D.stay / D.was * 100) : null;
const long = all.some(s => s.w > 1) ? '오래' : '많이';
// 첫 화면의 발견: 오래 버틴 글일수록 다음 주에도 남는다
const steps = [['w1', '처음 인용된 글'], ['w2', '2주째 인용된 글'], ['w3', '3주 이상 인용된 글']].map(([k, t]) => ({ t, ...D?.cell[k] })), told = steps.every(x => x.rate != null);
const finding = !told ? (rate == null ? '' : `<section class="fact"><h2>지난주 인용된 글 ${D.was.toLocaleString()}편 가운데 ${rate}%만 이번 주에도 인용됐습니다</h2></section>`) : `<section class="fact"><h2>${steps[2].rate > steps[0].rate ? '3주를 버틴 글이 팔 만한 지면입니다' : '지난주 글이 이번 주에도 남은 비율'}</h2><p>지난주 AI가 인용한 글 ${D.was.toLocaleString()}편을 이번 주에 다시 찾아봤습니다. 남은 글은 ${rate}%였고, 얼마나 버텨 온 글이냐에 따라 이렇게 갈렸습니다.</p><ol class="cols">${steps.map(x => `<li><i style="height:${Math.round(x.rate / Math.max(...steps.map(y => y.rate)) * 100)}%"></i><b>${x.rate}%</b><span>${x.t}<br>${x.was.toLocaleString()}편 가운데 ${x.stay.toLocaleString()}편</span></li>`).join('')}</ol>${D.cell.n1?.rate != null && D.cell.n3?.rate != null ? `<p>한 주에 세 번 이상 인용된 글은 ${D.cell.n3.rate}%가 남았고, 한 번 인용된 글은 ${D.cell.n1.rate}%가 남았습니다. 내 글이 어디에 드는지는 주소를 넣으면 글마다 나옵니다.</p>` : ''}<p class="src">출처: <a href="${GR}/sources">GenRank.com</a>, ${day(D.week)} 측정. <a href="${BASE}/how/">세는 법</a></p></section>`;
const board = (h, list) => `<section><h2>${h}</h2><ol class="board">${list.map(s => `<li><a href="${link(s.id)}">${esc(s.id)}</a><span>${s.l ? `${s.w}주 버틴 글 ${s.l}편` : `글 ${s.pages.length}편, ${s.n}회 인용`}</span>${(p => `<p>${esc(titleOf(p))}</p><p class="from"><a href="${GR}/c/${encodeURIComponent(p.c)}">GenRank.com ${esc(D.cats[p.c].name)}</a></p>`)(s.pages.find(named) || s.pages[0])}</li>`).join('')}</ol></section>`;
await page('/', { title: `${NAME} - AI가 인용한 내 글을 광고 지면으로`, desc: '언론사와 블로그 주소를 넣으면 AI 답이 근거로 적은 글을 찾아 줍니다. 그 자리를 광고 상품으로 묶어 브랜드에 보낼 제안서를 만듭니다.', js: 'find.js',
  body: `<main><section class="hero"><h1>AI가 인용한 내 글,<br>광고 지면으로 팝니다</h1><p class="when">다음 달 광고를 채우려고 영업 메일을 쓰기 전에, 어떤 글을 내세울지 여기서 고르세요.</p><form id="find"><label for="q">언론사나 블로그 주소</label><div><input id="q" name="q" placeholder="blog.naver.com/내아이디" autocapitalize="off" autocomplete="url" spellcheck="false" required><button>인용된 글 찾기</button></div><p id="msg" role="status">찾은 글을 골라 광고주에게 보낼 제안서까지 만듭니다.</p></form><div id="mine" hidden></div></section>
${D ? `${finding}<div class="two">${board(`${long} 인용된 언론`, top)}${board(`${long} 인용된 블로그`, blogs)}</div><p class="src">출처: <a href="${GR}/sources">GenRank.com</a>, ${day(D.week)} 측정</p>` : none}</main>` });

if (D) {
  for (const s of all) {
    const cs = [...new Set(s.pages.map(p => p.c))];
    await writeFile(`dist/d/${fileOf(s.id)}.json`, JSON.stringify({ id: s.id, week: D.week, pages: s.pages.map(p => ({ u: p.u, t: titleOf(p), n: p.n, w: p.w, c: p.c, cn: D.cats[p.c].name, o: D.odds(p)?.rate ?? null })), fresh: s.fresh, gone: s.gone.length, buyers: Object.fromEntries(cs.map(k => [k, D.cats[k].buyers.filter(b => b.r > 3).slice(0, 12)])) }));
    await page(`/s/${fileOf(s.id)}/`, { title: `${s.id} - AI가 인용한 글 ${s.pages.length}편`, desc: `${s.id}의 글 ${s.pages.length}편이 ${day(D.week)} 측정에서 AI 답에 ${s.n}회 인용됐습니다. 골라서 광고 지면 제안서를 만듭니다.`, js: 'offer.js', thin: s.k === 'site' || (s.pages.length < 2 && s.w < 2), // 글 한 편뿐인 곳과 기업 누리집이 섞인 사이트는 검색에 올리지 않습니다
      body: `<main data-seller="${esc(fileOf(s.id))}"><h1 class="small">${esc(s.id)}</h1><p class="sum">이번 주 AI 답이 이곳의 글 ${s.pages.length}편을 ${s.n}회 인용했습니다. 팔 지면을 고르면 아래 제안서가 채워집니다.</p>${D.was ? `<p class="move"><b>지난주와 견주면</b> 새로 인용된 글 ${s.fresh}편, 빠진 글 ${s.gone.length}편입니다. <a href="${BASE}/how/#next">남은 비율은 이렇게 셉니다</a></p>` : ''}<ul class="slots" id="slots">${s.pages.map(p => row(p, true)).join('')}</ul>${s.gone.length ? `<details class="gone"><summary>이번 주에 빠진 글 ${s.gone.length}편 보기</summary><ul>${s.gone.slice(0, 30).map(g => `<li><a href="${esc(g.u)}" rel="nofollow noopener">${esc(titleOf(g))}</a> ${esc(D.cats[g.c].name)}, 지난주 ${g.n}회</li>`).join('')}</ul></details>` : ''}${cs.slice(0, 6).map(k => src(k, D.cats[k].name)).join('')}<div id="maker"><noscript>제안서를 만들려면 자바스크립트가 필요합니다.</noscript></div></main>` });
  }
  await page('/c/', { title: `분야별 인용 지면 - ${NAME}`, desc: `AI가 근거로 인용한 언론과 블로그 글을 ${cats.length}개 분야로 나눠 봅니다.`, body: `<main><h1 class="small">분야별 지면</h1><p class="sum">광고주라면 분야를 골라, AI가 이미 읽고 있는 글의 주인에게 연락하세요.</p><ul class="cats">${cats.map(c => `<li><a href="${BASE}/c/${encodeURIComponent(c.key)}/">${esc(c.name)}</a> ${c.pages.filter(p => p.k !== 'site').length}편</li>`).join('')}</ul><p class="src">출처: <a href="${GR}">GenRank.com</a>, ${day(D.week)} 측정</p></main>` });
  for (const c of cats) { const ps = c.pages.filter(p => p.k !== 'site'); await page(`/c/${c.key}/`, { title: `${c.name}: AI가 인용한 지면 ${ps.length}편`, desc: `${c.name} 질문에 AI가 답하며 인용한 언론·블로그 글 ${ps.length}편과 연속 인용 주 수.`, body: `<main><h1 class="small">${esc(c.name)}</h1><p class="sum">이 분야 질문에 답할 때 AI가 근거로 적은 언론과 블로그 글입니다.</p><ul class="slots">${ps.map(p => row(p, false)).join('')}</ul>${src(c.key, c.name)}</main>` }); }
}
await page('/how/', { title: `세는 법 - ${NAME}`, desc: '인용 횟수와 연속 인용 주를 어떻게 세는지, 지면을 팔 때 지킬 것은 무엇인지 적었습니다.', body: `<main class="text"><h1 class="small">세는 법</h1><p>GenRank.com은 AI 서비스 여섯 곳에 매주 같은 질문을 하고, 답이 근거로 적은 주소를 공개합니다. 여기서는 그 가운데 언론, 블로그, 독립 사이트의 글만 모읍니다. 쇼핑몰, 지도, 공공기관, 백과사전은 뺐습니다. 포털이 옮겨 실은 기사는 원래 언론사를 알 수 없어 세지 않습니다.</p><h2>연속 인용</h2><p>같은 분야에서 같은 주소가 이번 주부터 거슬러 몇 주 내리 인용됐는지 셉니다. 한 주라도 빠지면 다시 1주부터입니다. 분야마다 많이 인용된 사이트 50곳, 사이트마다 글 10편까지만 받으므로 적게 인용된 글은 빠질 수 있습니다.</p><h2 id="next">다음 주에도 남은 비율</h2><p>지난주에 같은 조건이던 글들이 이번 주에도 인용됐는지 센 값입니다. 조건은 연속 인용 주(1주, 2주, 3주 이상)와 그 주 인용 횟수(1회, 2회, 3회 이상)입니다. 예를 들어 65%라고 적힌 글은, 지난주에 같은 조건이던 글 100편 가운데 65편쯤이 이번 주에도 인용됐다는 뜻입니다. 같은 조건의 글이 30편이 안 되면 적지 않습니다. 앞으로를 약속하는 값은 아닙니다.</p><p>빠진 글에는 실제로 인용이 끊긴 글과, 인용이 줄어 자료의 50곳, 10편 안에 들지 못한 글이 섞여 있습니다.</p><h2>지면을 팔 때</h2><p>돈을 받은 글과 배너에는 광고라고 적어야 합니다. 제안서에도 이 조건이 들어갑니다. 이미 인용된 글의 내용을 돈을 받고 몰래 바꾸는 상품은 만들 수 없습니다. AI가 다음 주에도 인용한다는 보장은 없습니다.</p>${D ? `<p class="src">지금 자료: ${day(D.week)} 측정, 비교한 주 ${D.weeks.length}개. 출처: <a href="${GR}/sources">GenRank.com</a></p>` : none}</main>` });
await page('/demo/', { title: `시연 영상 - ${NAME}`, desc: '주소를 넣어 인용된 글을 찾고, 지면을 골라 광고 제안서를 만들어 보내기까지 한 번에 보여 주는 영상입니다.', body: `<main><h1 class="small">시연 영상</h1><p class="sum">주소를 넣고 제안서를 보내기까지입니다. 소리는 없고 자막이 있습니다. 화면 속 제안은 예시이며 해당 매체가 보낸 것이 아닙니다.</p><video controls preload="metadata" playsinline poster="${BASE}/demo/poster.jpg" src="${BASE}/demo/demo.mp4"></video></main>` });
await page('/offer/', { title: `지면 제안서 - ${NAME}`, desc: 'AI가 인용한 글 옆 광고 지면 제안서입니다.', js: 'offer.js', body: '<main id="view"><p>제안서를 여는 중입니다.</p><noscript>제안서를 보려면 자바스크립트가 필요합니다.</noscript></main>' });
await writeFile('dist/404.html', `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>없는 주소</title><link rel="stylesheet" href="${BASE}/css/style.css"><main><h1 class="small">없는 주소입니다</h1><p>이번 주 인용에서 빠진 곳일 수 있습니다. <a href="${BASE}/">내 글 찾기</a></p></main></html>`);
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.filter(p => p !== '/offer/').map(p => `<url><loc>${esc(SITE + encodeURI(p))}</loc></url>`).join('')}</urlset>\n`);
console.log(`${paths.length}쪽, 지면 주인 ${all.length}곳`);
