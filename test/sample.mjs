// 화면 시험용으로 지어낸 자료입니다. 실제 매체, 글, 브랜드가 아닙니다. (SAMPLE=1 로 빌드할 때만 씁니다)
const C = [
  ['sample-bike', '실내 자전거(시험)'],
  ['sample-bank', '은행(시험)'],
  ['sample-move', '이삿짐센터(시험)'],
  ['sample-tea', '차(시험)'],
];
const S = [
  ['news.example.kr', 'media'],
  ['daily.example.com', 'media'],
  ['blog.naver.com/sample-writer', 'portal'],
  ['guide.example.net', 'other'],
  ['industry.example.org', 'media'],
];
const mk = (wi) => ({
  cats: Object.fromEntries(
    C.map(([k, name], ci) => [
      k,
      {
        name,
        answers: 24,
        pages: S.flatMap(([s, t], si) =>
          Array.from({ length: 1 + ((si + ci) % 3) }, (_, i) => ({
            s,
            u: `https://${s}/${k}/${i}`,
            t: `${name.replace('(시험)', '')} 고르기 전에 볼 것 ${i + 1}`,
            n: 1 + ((si * 3 + i + ci) % 5),
            k: t === 'media' ? 'media' : t === 'portal' ? 'blog' : 'site',
          })),
        ).filter((_, i) => wi === 3 || (i + ci) % (4 - wi) === 0),
      },
    ]),
  ),
});
export const weeks = Object.fromEntries(['2026-11-29', '2026-12-06', '2026-12-13', '2026-12-20'].map((w, i) => [w, mk(i)]));
export const ranks = Object.fromEntries(
  C.map(([k]) => [
    k,
    Array.from({ length: 12 }, (_, i) => ({ r: i + 1, name: `시험 브랜드 ${i + 1}`, slug: `sample-${i + 1}` })),
  ]),
);
