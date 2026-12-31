// 신문 한 면을 짜는 곳. 빌드(첫 HTML)와 브라우저가 같은 함수를 씁니다.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const day = (w) => {
  const [y, m, d] = w.split('-');
  return `${y}년 ${+m}월 ${+d}일`;
};
export const TYPES = { banner: '글 옆 광고', bottom: '지면 아래 띠 광고', article: '같은 주제의 광고 글' };
const GR = 'https://www.genrank.com/ko-kr',
  safe = (u) => (/^https?:\/\//i.test(u) ? u : '#');

const since = (p) => {
  const d = new Date(Date.parse(p.k + 'T00:00:00Z') - (p.w - 1) * 7 * 864e5);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;
};
// 기사 본문을 지어내지 않고, 이 글에 대해 자료로 말할 수 있는 것만 신문 문장으로 적습니다. 머리기사는 모두, 나머지는 한두 가지만 적습니다.
export function story(p, k, i = 0) {
  const n = `AI가 이 글을 답의 근거로 ${p.n}번 적었다.`,
    run = p.w > 1 ? `${since({ ...p, k })} 측정부터 ${p.w}주째 한 주도 빠지지 않았다.` : p.f ? '이번 주에 새로 잡힌 글이다.' : '';
  const rank =
      p.of > 4
        ? p.r === 1
          ? `「${p.cn}」 답에 인용된 글 ${p.of}편 가운데 인용이 가장 많다.`
          : `「${p.cn}」 답에는 이 글을 포함해 ${p.of}편이 인용됐다.`
        : '',
    odds = p.o != null ? `지난주에 이만큼 인용된 글은 100편에 ${p.o}편꼴로 이번 주에도 남았다.` : '';
  return (
    i === 0
      ? [n, run, rank, odds]
      : i === 1
        ? [run || n, `이번 주에는 ${p.n}번 적혔다.`]
        : i === 2
          ? [n, odds || run]
          : [n, rank || run]
  )
    .filter(Boolean)
    .join(' ');
}

function ad(o, edit) {
  const hint = o.hint || '브랜드 이름',
    n = Math.max(4, (o.b || hint).length),
    st = `style="--n:${n}"`,
    pic = o.pic ? `<img src="${esc(o.pic)}" alt="${esc(o.b)} 광고 사진">` : '';
  if (!edit)
    return `<div class="ad ${o.y} ${o.b ? 'on' : ''}" ${st}><span class="tag">광고</span>${pic}<p class="b">${esc(o.b || '빈 광고 자리')}</p>${o.l ? `<p class="l">${esc(o.l)}</p>` : ''}</div>`;
  return `<div class="ad ${o.y} ${o.b ? 'on' : ''}" ${st}><span class="tag">${o.b ? '광고' : '빈 광고 자리'}</span>${pic}<input class="b" maxlength="16" value="${esc(o.b)}" placeholder="${esc(hint)}" aria-label="광고할 브랜드 이름" autocomplete="off"><textarea class="l" rows="2" maxlength="44" placeholder="광고에 넣을 한 줄" aria-label="광고 문구">${esc(o.l)}</textarea><label class="ph"><span>${o.pic ? '사진 바꾸기' : '사진 넣기'}</span><input type="file" accept="image/*,video/*"></label><button type="button" class="shoot">카메라로 움직이게 찍기</button></div>`;
}
const piece = (p, tag, own, k, i) =>
  `<${tag}><a href="${esc(safe(p.u))}" rel="nofollow noopener">${esc(p.t)}</a></${tag}><p class="by">${own ? `${esc(p.s)}, ` : ''}<a href="${GR}/c/${encodeURIComponent(p.c)}">GenRank.com ${esc(p.cn)}</a></p><p class="st">${esc(story(p, k, i))}</p>`;

// 지면이 나간 뒤의 주별 기록. rows: [{ t, u, h: [횟수 | 0 없음 | null 재지 않음] }]
const md = (w) => `${+w.slice(5, 7)}.${+w.slice(8)}`;
export function fate(rows) {
  const on = rows.filter((r) => r.h.at(-1) != null),
    live = on.filter((r) => r.h.at(-1) > 0).length;
  if (!on.length) return '이 글들의 분야는 이번 주에 재지 않았습니다.';
  return live === on.length
    ? `지면의 글 ${on.length}편이 이번 주에도 모두 인용됐습니다.`
    : live
      ? `지면의 글 ${on.length}편 가운데 ${live}편이 이번 주에도 인용됐습니다.`
      : `지면의 글 ${on.length}편이 이번 주 자료에는 없습니다.`;
}
export function trail(rows, weeks, from) {
  const cut = Math.max(0, weeks.length - 6),
    ws = weeks.slice(cut);
  return `<table class="trail"><thead><tr><th scope="col">지면의 글</th>${ws.map((w) => `<th scope="col"${w === from ? ' class="from"' : ''}>${md(w)}${w === from ? '<b>지면</b>' : ''}</th>`).join('')}</tr></thead><tbody>${rows
    .map(
      (r) =>
        `<tr><th scope="row"><a href="${esc(safe(r.u))}" rel="nofollow noopener">${esc(r.t)}</a></th>${r.h
          .slice(cut)
          .map(
            (n, i) =>
              `<td class="${n == null ? 'no' : n ? 'on' : 'off'}${from && ws[i] > from ? ' after' : ''}">${n == null ? '<span class="hid">재지 않음</span>' : n || '<span class="hid">자료에 없음</span>'}</td>`,
          )
          .join('')}</tr>`,
    )
    .join('')}</tbody></table>`;
}

// o: { s 이름, k 측정 주, p 글들, b 브랜드, l 문구, pic 사진, y 자리 }
export function paper(o, edit = false) {
  const [a, ...rest] = o.p,
    y = TYPES[o.y] ? o.y : 'banner',
    x = ad({ ...o, y }, edit),
    more = rest.slice(0, y === 'article' ? 2 : 3);
  return `<article class="paper ${y}"><div class="mast"><span>${day(o.k)} 측정</span><strong>${esc(o.s)}</strong><span>AI가 인용한 지면</span></div><div class="lead"><div class="main">${piece(a, 'h2', o.mix, o.k, 0)}</div>${y === 'banner' ? x : ''}</div>${more.length || y === 'article' ? `<div class="rest n${more.length + (y === 'article')}">${y === 'article' ? x : ''}${more.map((p, i) => `<div>${piece(p, 'h3', o.mix, o.k, i + 1)}</div>`).join('')}</div>` : ''}${y === 'bottom' ? x : ''}<p class="foot">광고를 앉혀 본 시안이며 실제로 실린 광고가 아닙니다. 출처: <a href="${GR}">GenRank.com</a></p></article>`;
}
