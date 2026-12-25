const base = document.body.dataset.base, $ = s => document.querySelector(s);
const h = (tag, p = {}, ...kids) => { const e = Object.assign(document.createElement(tag), p); e.append(...kids.filter(k => k != null && k !== '')); return e; };
const TYPES = { banner: '글 옆 배너 (광고 표시)', bottom: '글 아래 안내 상자 (광고 표시)', article: '같은 주제의 새 광고 글 (광고 표시)' };
const won = n => Number(n).toLocaleString('ko-KR') + '원', day = w => { const [y, m, d] = w.split('-'); return `${y}년 ${+m}월 ${+d}일`; };
const enc = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
const safe = u => (/^https?:\/\//i.test(u) ? u : '#');

const eun = t => { const c = t.charCodeAt(t.length - 1) - 44032; return c >= 0 && c < 11172 ? t + (c % 28 ? '은' : '는') : `${t} 브랜드는`; };
function sheet(o) {
  const cat = o.c || o.p[0].cn;
  const best = o.p.filter(p => p.o != null).sort((a, b) => b.o - a.o)[0];
  const n = o.p.reduce((a, p) => a + p.n, 0), long = Math.max(...o.p.map(p => p.w));
  return h('article', { className: 'sheet' }, h('p', { className: 'to', textContent: o.b ? `${o.b} 담당자님께` : '광고 담당자님께' }), h('h2', { textContent: `AI가 근거로 읽는 「${cat}」 지면을 제안합니다` }),
    h('p', { textContent: `${day(o.k)} 측정에서 AI 서비스들이 ${o.s}의 글 ${o.p.length}편을 ${n}회 인용했습니다.${long > 1 ? ` 가장 오래된 글은 ${long}주 연속입니다.` : ''}${best ? ` 지난주에 「${best.t}」만큼 오래, 자주 인용된 글은 100편 가운데 ${best.o}편꼴로 이번 주에도 인용됐습니다.` : ''}${o.b ? ` ${eun(o.b)} 「${cat}」 질문의 AI 답에 이미 이름이 나옵니다.` : ''}` }),
    h('table', {}, h('thead', {}, h('tr', {}, ...['글', '분야', '인용', ...(long > 1 ? ['연속'] : [])].map(x => h('th', { textContent: x })))), h('tbody', {}, ...o.p.map(p => h('tr', {}, h('td', {}, h('a', { href: safe(p.u), rel: 'noopener', textContent: p.t })), h('td', {}, h('a', { href: `https://www.genrank.com/ko-kr/c/${encodeURIComponent(p.c)}`, textContent: p.cn })), h('td', { textContent: `${p.n}회` }), ...(long > 1 ? [h('td', { textContent: `${p.w}주` })] : []))))),
    o.b && o.g ? h('p', { className: 'src' }, h('a', { href: `https://www.genrank.com/ko-kr/e/${encodeURIComponent(o.g)}`, rel: 'noopener', textContent: `GenRank.com에서 ${o.b} 순위 보기` })) : '',
    h('dl', {}, h('dt', { textContent: '상품' }), h('dd', { textContent: TYPES[o.y] || TYPES.banner }), h('dt', { textContent: '기간' }), h('dd', { textContent: `${o.m}주` }), h('dt', { textContent: '금액' }), h('dd', { textContent: o.v ? `${won(o.v)} (부가세 별도)` : '협의' }), h('dt', { textContent: '문의' }), h('dd', { textContent: o.e || '지면 주인에게 직접' })),
    h('p', { className: 'src', textContent: '모든 상품에 광고 표시를 합니다. AI가 앞으로도 이 글을 인용하거나 브랜드를 추천한다고 보장하지 않습니다. 출처: GenRank.com' }));
}
async function maker(file) {
  const box = $('#maker'); let d;
  try { d = await (await fetch(`${base}/d/${encodeURIComponent(file)}.json`, { signal: AbortSignal.timeout(12000) })).json(); }
  catch { box.append(h('p', { className: 'empty', textContent: '제안서 자료를 불러오지 못했습니다. 새로 고쳐 주세요.' })); return; }
  try { const old = JSON.parse(localStorage.getItem('jimyeon') || '[]').filter(m => m.f !== file); localStorage.setItem('jimyeon', JSON.stringify([{ id: d.id, f: file, week: d.week, n: d.pages.length }, ...old].slice(0, 3))); } catch { /* 저장이 막혀도 제안서는 만듭니다 */ }
  const lis = [...document.querySelectorAll('#slots li')];
  const boxes = lis.map((li, i) => { const c = h('input', { type: 'checkbox', checked: i < 3 }); c.setAttribute('aria-label', `${d.pages[i].t} 고르기`); li.prepend(c); return c; });
  const buyer = h('select'), type = h('select', {}, ...Object.entries(TYPES).map(([v, t]) => h('option', { value: v, textContent: t }))), term = h('select', {}, ...[4, 8, 12].map(v => h('option', { value: v, textContent: `${v}주` })));
  const price = h('input', { inputMode: 'numeric', placeholder: '예: 300000' }), mail = h('input', { type: 'email', placeholder: '받을 이메일', autocomplete: 'email' });
  const out = h('div'), msg = h('p', { role: 'status' }), field = (t, e) => h('label', {}, h('span', { textContent: t }), e);
  const cur = () => ({ s: d.id, k: d.week, p: d.pages.filter((_, i) => boxes[i].checked).slice(0, 12), b: buyer.value, c: buyer.selectedOptions[0]?.dataset.c || '', g: buyer.selectedOptions[0]?.dataset.g || '', y: type.value, m: +term.value, v: +price.value.replace(/\D/g, '') || 0, e: mail.value.trim() });
  const buyers = () => { const keep = buyer.value, seen = new Map(); for (const p of cur().p) for (const b of d.buyers[p.c] || []) if (!seen.has(b.name)) seen.set(b.name, { t: `${b.name} (${p.cn} ${b.r}위)`, c: p.cn, g: b.slug }); buyer.replaceChildren(h('option', { value: '', textContent: '정하지 않음' }), ...[...seen].map(([v, x]) => { const e = h('option', { value: v, textContent: x.t }); e.dataset.c = x.c; e.dataset.g = x.g || ''; return e; })); if (seen.has(keep)) buyer.value = keep; };
  const acts = ['제안서 인쇄·PDF', '링크 복사', '메일로 보내기'].map(t => h('button', { type: 'button', textContent: t }));
  const url = () => `${location.origin}${base}/offer/#${enc(cur())}`;
  const draw = () => { const o = cur(), ok = o.p.length > 0; out.replaceChildren(ok ? sheet(o) : h('p', { className: 'empty', textContent: '위에서 팔 지면을 하나 이상 골라 주세요.' })); acts.forEach(b => { b.disabled = !ok; }); };
  acts[0].onclick = () => print();
  acts[1].onclick = async () => { try { await navigator.clipboard.writeText(url()); msg.textContent = '복사했습니다. 적은 이메일과 금액도 링크에 들어 있으니 보낼 곳에만 주세요.'; } catch { msg.replaceChildren('복사가 막혀 있습니다. 이 주소를 길게 눌러 복사하세요: ', h('a', { href: url(), textContent: '제안서' })); } };
  acts[2].onclick = () => { const o = cur(); location.href = `mailto:?subject=${encodeURIComponent(`[지면 제안] AI가 인용한 ${o.c || o.p[0].cn} 글`)}&body=${encodeURIComponent(`안녕하세요. ${o.s}입니다.\n\nAI 답이 근거로 인용한 저희 글 ${o.p.length}편의 광고 지면을 제안드립니다.\n\n${url()}`)}`; };
  boxes.forEach(b => b.addEventListener('change', () => { buyers(); draw(); })); [buyer, type, term, price, mail].forEach(e => e.addEventListener('input', draw));
  box.append(h('h2', { textContent: '제안서' }), h('div', { className: 'form' }, field('보낼 브랜드', buyer), field('상품', type), field('기간', term), field('금액(원)', price), field('문의 이메일', mail)), h('p', { className: 'src', textContent: '보낼 브랜드에는 같은 분야 AI 답에 나오지만 3위 안에는 들지 못한 곳을 넣었습니다. 인물이나 작품처럼 광고주가 될 수 없는 분야에는 목록이 없습니다.' }), out, h('div', { className: 'acts' }, ...acts), msg);
  buyers(); draw();
}
const main = $('main[data-seller]'), view = $('#view');
if (main) maker(main.dataset.seller);
if (view) { try { const o = dec(location.hash.slice(1)); if (!o.p?.length) throw 0; view.replaceChildren(sheet(o), h('div', { className: 'acts' }, h('button', { type: 'button', textContent: '인쇄·PDF', onclick: () => print() }))); } catch { view.replaceChildren(h('h1', { className: 'small', textContent: '제안서를 열지 못했습니다' }), h('p', {}, '링크가 잘렸을 수 있습니다. 보낸 분께 다시 받거나 ', h('a', { href: `${base}/`, textContent: '직접 만들어 보세요' }), '.')); } }
