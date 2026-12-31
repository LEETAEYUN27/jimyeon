// 보낸 지면이 그 뒤로도 인용되는지 따라갑니다. 장부는 이 기기에만 적습니다.
import { day, fate } from './paper.js';
const base = document.body.dataset.base,
  KEY = 'jimyeon-sent';
export const enc = (o) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const dec = (s) =>
  JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
// 움직이는 사진은 여섯 장면을 링크 뒤에 ~로 이어 붙입니다
export const linkOf = (o, photo) => {
  const { pic, i, mv, buyers, ...x } = o;
  return `${location.origin}${base}/offer/#${[enc({ ...x, i: photo && !mv ? i : undefined, p: o.p.slice(0, 8) }), ...(photo && mv ? mv : [])].join('~')}`;
};
export const open = (hash) => {
  const [j, ...mv] = hash.split('~'),
    o = dec(j);
  if (mv.length === 6) {
    o.mv = mv;
    o.i = mv[0];
  }
  return o;
};

export const sent = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
};
const put = (l) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(l.slice(0, 12)));
    return true;
  } catch {
    return false;
  }
};
const same = (a, o) => a.s === o.s && a.b === o.b && a.k === o.k;
export const note = (o) => {
  const { pic, i, mv, ...x } = o;
  return put([{ ...x, p: o.p.slice(0, 8) }, ...sent().filter((a) => !same(a, o))]);
};
export const drop = (o) => put(sent().filter((a) => !same(a, o)));

// 글마다 주별 인용 횟수. null은 그 주에 재지 않은 분야, 0은 그 주 자료에 없는 글입니다.
export async function follow(o) {
  const files = new Map(
    await Promise.all(
      [...new Set(o.p.map((p) => p.c))].map(async (c) => {
        const r = await fetch(`${base}/d/t/${encodeURIComponent(c)}.json`, { signal: AbortSignal.timeout(12000) });
        if (!r.ok) throw new Error(r.status);
        return [c, await r.json()];
      }),
    ),
  );
  const weeks = files.get(o.p[0].c).weeks;
  return {
    weeks,
    rows: o.p.map((p) => {
      const f = files.get(p.c);
      return { t: p.t, u: p.u, h: f.u[p.u] || f.on.map((x) => (x ? 0 : null)) };
    }),
  };
}
export const report = (o, t) =>
  `안녕하세요. ${o.s}입니다.\n${day(t.weeks.at(-1))} 측정 소식을 전합니다. ${fate(t.rows)}\n\n${t.rows.map((r) => `- ${r.t}: ${r.h.at(-1) ? `${r.h.at(-1)}회 인용` : r.h.at(-1) === 0 ? '이번 주 자료에 없음' : '이번 주에 재지 않음'}`).join('\n')}\n\n지면과 주별 기록: ${linkOf(o)}\n출처: GenRank.com`;

// 광고 기간 동안 화요일마다 울리는 달력 파일
export function reminder(o) {
  const d = new Date(Date.now() + 9 * 36e5);
  do d.setUTCDate(d.getUTCDate() + 1);
  while (d.getUTCDay() !== 2);
  const at = d.toISOString().slice(0, 10).replace(/-/g, ''),
    clean = (s) =>
      String(s)
        .replace(/([\\;,])/g, '\\$1')
        .replace(/\s+/g, ' ');
  return URL.createObjectURL(
    new Blob(
      [
        [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//jimyeon//KO',
          'BEGIN:VEVENT',
          `UID:${Date.now()}@jimyeon`,
          `DTSTAMP:${at}T000000Z`,
          `DTSTART:${at}T010000Z`,
          'DURATION:PT15M',
          `RRULE:FREQ=WEEKLY;COUNT=${o.m || 4}`,
          `SUMMARY:${clean(o.b || o.s)} 지면 소식 보내기`,
          `URL:${location.origin}${base}/`,
          'BEGIN:VALARM',
          'ACTION:DISPLAY',
          'DESCRIPTION:지면 소식',
          'TRIGGER:PT0M',
          'END:VALARM',
          'END:VEVENT',
          'END:VCALENDAR',
          '',
        ].join('\r\n'),
      ],
      { type: 'text/calendar' },
    ),
  );
}
