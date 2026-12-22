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
