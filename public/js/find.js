import { sellerOf, fileOf } from './seller.js';
const base = document.body.dataset.base, f = document.getElementById('find'), msg = document.getElementById('msg');
f.addEventListener('submit', async e => {
  e.preventDefault(); const s = sellerOf(f.q.value);
  if (!s) { msg.textContent = '주소를 알아보지 못했습니다. 네이버 블로그는 blog.naver.com/아이디 처럼 적어 주세요.'; return; }
  const slow = setTimeout(() => { msg.textContent = '응답이 늦어지고 있습니다. 조금만 기다려 주세요.'; }, 2500); msg.textContent = '이번 주 인용을 찾고 있습니다.';
  try {
    const r = await fetch(`${base}/d/${encodeURIComponent(fileOf(s))}.json`, { signal: AbortSignal.timeout(12000) });
    if (r.ok) { location.href = `${base}/s/${encodeURIComponent(fileOf(s))}/`; return; }
    msg.textContent = r.status === 404 ? `${s}의 글은 이번 주 자료에 없습니다. 분야별 지면에서 어떤 글이 인용되는지 먼저 보세요.` : '자료를 불러오지 못했습니다. 잠시 뒤 다시 눌러 주세요.';
  } catch { msg.textContent = '자료를 불러오지 못했습니다. 인터넷을 확인하고 다시 눌러 주세요.'; } finally { clearTimeout(slow); }
});

// 전에 찾아본 주소는 이 기기에만 적어 두고, 다시 왔을 때 새 측정에서 달라진 것을 먼저 보여 줍니다.
let mine = []; try { mine = JSON.parse(localStorage.getItem('jimyeon') || '[]').slice(0, 3); } catch { /* 저장이 막힌 브라우저 */ }
const box = document.getElementById('mine'), lines = await Promise.all(mine.map(async m => {
  const r = await fetch(`${base}/d/${encodeURIComponent(m.f)}.json`).catch(() => null); if (!r) return null;
  const p = document.createElement('p'), a = document.createElement('a'); a.textContent = m.id;
  if (r.status === 404) { a.href = `${base}/c/`; p.append(a, ' 이번 주에는 인용된 글이 없습니다.'); return p; }
  if (!r.ok) return null; const d = await r.json(); a.href = `${base}/s/${encodeURIComponent(m.f)}/`;
  p.append(a, ` 인용된 글 ${d.pages.length}편${m.week !== d.week ? ` (지난번에 봤을 때 ${m.n}편)` : ''}, 새로 들어온 글 ${d.fresh}편, 빠진 글 ${d.gone}편`); return p;
}));
if (lines.some(Boolean)) { const h = document.createElement('h2'); h.textContent = '전에 찾아본 지면'; box.append(h, ...lines.filter(Boolean)); box.hidden = false; }
