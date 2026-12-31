// 첫 화면의 지면 매물 광고란. 인용된 글 하나가 팔 수 있는 자리 하나입니다.
import { esc } from '../public/js/paper.js';
import { hasBuyers } from './model.mjs';

// 광고 심의가 따로 있는 업종은 매물로 내걸지 않습니다
const REVIEWED = /병원|의원|요양|한의|치과|성형|변호사|로펌|법무|의약|건강기능|주류|맥주|막걸리|소주|와인|위스키|대출/;

const md = (d) => `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;
// 측정은 일요일에 시작하고 이틀 뒤 화요일이면 새 호가 나옵니다
export const nextIssue = (week) => md(new Date(Date.parse(`${week}T00:00:00Z`) + 9 * 864e5));

// 한 매체와 한 분야에서 한 자리씩만 골라 여러 곳이 섞이게 합니다
function pick(pages, size, used = new Set()) {
  const out = [];
  for (const p of pages) {
    if (used.has(p.s) || used.has(p.c)) continue;
    used.add(p.s).add(p.c);
    out.push(p);
    if (out.length === size) break;
  }
  return out;
}

export function market(D, { named, link, brandLink, brands, base, genrank }) {
  const slots = Object.values(D.cats)
    .filter((c) => hasBuyers(c.key) && !REVIEWED.test(c.name))
    .flatMap((c) => c.pages)
    .filter((p) => p.k !== 'site' && named(p) && p.t.length > 7 && p.t.length < 44);
  const used = new Set();
  const steady = pick([...slots].sort((a, b) => b.w - a.w || b.n - a.n).slice(4), 6, used);
  const isNew = (p) => p.f && p.w === 1;
  const fresh = pick(
    slots.filter(isNew).sort((a, b) => b.n - a.n),
    8,
    used,
  );

  const ad = (p) => {
    const cat = D.cats[p.c],
      left = D.odds(p)?.rate;
    return `<li>
      <a href="${link(p.s)}#a=${encodeURIComponent(p.u)}">
        <b>${esc(cat.name)}</b>
        <strong>${esc(p.t)}</strong>
        <span>${esc(p.s)}. ${p.w > 1 ? `${p.w}주째 인용, ` : ''}이번 주 ${p.n}회.${left ? ` 이런 글은 100편에 ${left}편꼴로 다음 주에도 남음.` : ''} <u>이 옆에 앉혀 보기</u></span>
      </a>
      <small><a href="${genrank}/c/${encodeURIComponent(p.c)}">GenRank.com ${esc(cat.name)}</a></small>
    </li>`;
  };
  const column = (title, note, list) =>
    list.length ? `<div><h3>${title}</h3><p>${note}</p><ul class="ads">${list.map(ad).join('')}</ul></div>` : '';

  // 분야마다 한 곳씩, 브랜드 쪽으로 가는 길
  const seen = new Set();
  const names = [...brands.values()]
    .filter((b) => b.name.length < 14 && !seen.has(b.cat.key) && seen.add(b.cat.key))
    .slice(0, 30);

  return `<section class="market">
    <h2>이번 주에 팔 만한 자리</h2>
    <p>AI가 인용한 언론과 블로그 글 ${slots.length.toLocaleString()}편의 옆자리입니다. ${slots.filter(isNew).length.toLocaleString()}편은 이번 주에 새로 들어왔습니다. 자리를 누르면 그 글이 머리기사인 지면이 펴집니다. 매체가 내놓은 상품이 아니라 인용 기록으로 고른 자리라, 광고를 받는지는 매체에 물어야 합니다.</p>
    <p class="next">다음 호는 <b>${nextIssue(D.week)} 화요일</b>에 나오고 자리가 바뀝니다. <a href="${base}/next.ics">달력에 넣기</a></p>
    <div class="two">
      ${column('오래 버틴 자리', '매주 빠지지 않고 인용된 글 옆입니다.', steady)}
      ${column('새로 난 자리', '이번 주에 처음 인용된 글 옆입니다.', fresh)}
    </div>
    <p class="issues"><a href="${base}/c/">분야별로 모든 자리 보기</a></p>
    ${names.length ? `<h3>광고를 낼 만한 브랜드</h3><p>AI 답에 이름은 나오지만 3위 안에는 못 든 곳입니다. 누르면 그 브랜드가 들어갈 지면이 나옵니다.</p><p class="names">${names.map((b) => `<a href="${brandLink(b)}">${esc(b.name)}</a>`).join(' ')}</p>` : ''}
  </section>`;
}
