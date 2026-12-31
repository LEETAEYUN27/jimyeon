import { sellerOf, fileOf } from './seller.js';
import { fate } from './paper.js';
import { sent, drop, follow, report, linkOf } from './track.js';
const base = document.body.dataset.base,
  f = document.getElementById('find'),
  msg = document.getElementById('msg');
f.addEventListener('submit', async (e) => {
  e.preventDefault();
  const s = sellerOf(f.q.value);
  if (!s) {
    msg.textContent = '주소를 알아보지 못했습니다. 네이버 블로그는 blog.naver.com/아이디 처럼 적어 주세요.';
    return;
  }
  const slow = setTimeout(() => {
    msg.textContent = '응답이 늦어지고 있습니다. 조금만 기다려 주세요.';
  }, 2500);
  msg.textContent = '이번 주 인용을 찾고 있습니다.';
  try {
    const r = await fetch(`${base}/d/${encodeURIComponent(fileOf(s))}.json`, { signal: AbortSignal.timeout(12000) });
    if (r.ok) {
      location.href = `${base}/s/${encodeURIComponent(fileOf(s))}/`;
      return;
    }
    msg.textContent =
      r.status === 404
        ? `${s}의 글은 이번 주 자료에 없습니다. 분야별 지면에서 어떤 글이 인용되는지 먼저 보세요.`
        : '자료를 불러오지 못했습니다. 잠시 뒤 다시 눌러 주세요.';
  } catch {
    msg.textContent = '자료를 불러오지 못했습니다. 인터넷을 확인하고 다시 눌러 주세요.';
  } finally {
    clearTimeout(slow);
  }
});

// 보낸 지면 장부: 다시 온 사람에게는 이것이 첫 화면입니다
const led = document.getElementById('ledger'),
  el = (t, p, ...k) => {
    const e = Object.assign(document.createElement(t), p);
    e.append(...k);
    return e;
  },
  book = sent();
if (book.length) {
  const list = el('ul', {});
  led.append(el('h2', { textContent: '보낸 지면' }), list);
  led.hidden = false;
  for (const o of book) {
    const st = el('p', { textContent: '이번 주 기록을 찾고 있습니다.' }),
      say = el('button', { type: 'button', textContent: '이번 주 소식 복사', disabled: true }),
      li = el(
        'li',
        {},
        el('b', { textContent: o.b || '빈 광고 자리' }),
        el('span', { textContent: `${o.s}, ${+o.k.slice(5, 7)}월 ${+o.k.slice(8)}일 지면` }),
        st,
        el(
          'div',
          {},
          say,
          el('a', { href: linkOf(o), textContent: '지면 펴기' }),
          el('button', {
            type: 'button',
            className: 'x',
            textContent: '지우기',
            onclick: () => {
              drop(o);
              li.remove();
              if (!list.children.length) led.hidden = true;
            },
          }),
        ),
      );
    list.append(li);
    follow(o)
      .then((t) => {
        const n = t.weeks.filter((w) => w > o.k).length,
          out = t.rows.filter((r) => r.h.at(-1) === 0);
        st.textContent = n
          ? `보낸 뒤 ${n}주. ${fate(t.rows)}`
          : '이번 주에 보냈습니다. 다음 측정이 나오면 여기서 먼저 알려 드립니다.';
        if (n && out.length)
          st.append(' ', el('a', { href: `${base}/s/${encodeURIComponent(fileOf(o.s))}/`, textContent: '새 글로 다시 짜기' }));
        say.disabled = false;
        say.onclick = async () => {
          try {
            await navigator.clipboard.writeText(report(o, t));
            say.textContent = '복사했습니다';
          } catch {
            say.textContent = '복사가 막혀 있습니다';
          }
          setTimeout(() => {
            say.textContent = '이번 주 소식 복사';
          }, 2500);
        };
      })
      .catch(() => {
        st.textContent = '이번 주 기록을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.';
      });
  }
}

// 전에 찾아본 주소는 이 기기에만 적어 두고, 다시 왔을 때 새 측정에서 달라진 것을 먼저 보여 줍니다.
let mine = [];
try {
  mine = JSON.parse(localStorage.getItem('jimyeon') || '[]').slice(0, 3);
} catch {
  /* 저장이 막힌 브라우저 */
}
const box = document.getElementById('mine'),
  lines = await Promise.all(
    mine.map(async (m) => {
      const r = await fetch(`${base}/d/${encodeURIComponent(m.f)}.json`).catch(() => null);
      if (!r) return null;
      const p = document.createElement('p'),
        a = document.createElement('a');
      a.textContent = m.id;
      if (r.status === 404) {
        a.href = `${base}/c/`;
        p.append(a, ' 이번 주에는 인용된 글이 없습니다.');
        return p;
      }
      if (!r.ok) return null;
      const d = await r.json();
      a.href = `${base}/s/${encodeURIComponent(m.f)}/`;
      p.append(
        a,
        ` 인용된 글 ${d.pages.length}편${m.week !== d.week ? ` (지난번에 봤을 때 ${m.n}편)` : ''}, 새로 들어온 글 ${d.fresh}편, 빠진 글 ${d.gone}편`,
      );
      return p;
    }),
  );
if (lines.some(Boolean)) {
  const h = document.createElement('h2');
  h.textContent = '전에 찾아본 지면';
  box.append(h, ...lines.filter(Boolean));
  box.hidden = false;
}
