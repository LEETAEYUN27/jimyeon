import test from 'node:test';
import assert from 'node:assert/strict';
import { sellerOf, fileOf } from '../public/app/seller.js';
import { lzw } from '../public/app/gif.js';
import { fate } from '../public/app/paper.js';
import { slim, assemble, kindOf } from '../src/model.mjs';
test('지면 주인', () => {
  assert.equal(sellerOf('https://m.blog.naver.com/PostView.naver?blogId=Abc&logNo=1'), 'blog.naver.com/abc');
  assert.equal(sellerOf('blog.naver.com/abc/22'), 'blog.naver.com/abc');
  assert.equal(sellerOf('blog.naver.com'), null);
  assert.equal(sellerOf('www.example.co.kr/a?b=1'), 'example.co.kr');
  assert.equal(sellerOf('brunch.co.kr/@kim/3'), 'brunch.co.kr/@kim');
  assert.equal(sellerOf('그냥 글자'), null);
  assert.equal(sellerOf('../../etc'), null);
  assert.equal(fileOf('brunch.co.kr/@kim'), 'brunch.co.kr~@kim');
});
const res = (urls, type = 'media') => ({
  category: { name_ko: '분야' },
  answers: [{ answers: 6 }],
  domains: [{ domain: 'a.kr', type, urls: urls.map((u) => ({ url: `https://a.kr/${u}`, title: u, responses: 2 })) }],
});
test('연속 인용 주', () => {
  const W = (o) => ({ cats: { c: slim(res(o)) } });
  const a = assemble({ '2026-12-06': W(['x', 'y']), '2026-12-13': W(['x']), '2026-12-20': W(['x', 'y']) });
  assert.deepEqual(
    a.cats.c.pages.map((p) => [p.t, p.w]),
    [
      ['x', 3],
      ['y', 1],
    ],
  );
  assert.deepEqual([a.was, a.stay], [1, 1]);
  assert.equal(a.sellers['a.kr'].n, 4);
  assert.equal(assemble({ '2026-12-06': W(['x']), '2026-12-20': W(['x']) }).cats.c.pages[0].w, 1);
  assert.equal(slim(res(['x'], 'shopping')).pages.length, 0);
  assert.equal(assemble({}), null);
});
test('글마다 주별 기록', () => {
  const W = (o) => ({ cats: { c: slim(res(o)) } }),
    a = assemble({ '2026-12-06': W(['x', 'y']), '2026-12-13': { cats: {} }, '2026-12-20': W(['x']) });
  assert.deepEqual(a.past.c.u['https://a.kr/x'], [2, null, 2]);
  assert.deepEqual(a.past.c.u['https://a.kr/y'], [2, null, 0]);
  assert.match(fate([{ h: [2, 2] }, { h: [2, 0] }]), /2편 가운데 1편/);
  assert.match(fate([{ h: [2, null] }]), /재지 않았/);
});
test('지면이 아닌 곳', () => {
  for (const s of ['v.daum.net', 'n.news.naver.com', 'news.nate.com', 'genrank.com', 'seoul.go.kr'])
    assert.equal(kindOf(s, 'blog'), null);
  assert.equal(kindOf('blog.naver.com/abc', 'blog'), 'blog');
  assert.equal(kindOf('a.tistory.com', 'site'), 'blog');
  assert.equal(kindOf('energy-news.co.kr', 'site'), 'media');
  assert.equal(kindOf('coex.co.kr', 'site'), 'site');
  assert.equal(sellerOf('https://velog.io/@Kim/post'), 'velog.io/@kim');
  assert.equal(sellerOf('https://mobile.newsis.com/view/1'), 'newsis.com');
});
test('다음 주에도 남은 비율', () => {
  const W = (o) => ({ cats: { c: slim(res(o)) } }),
    old = Array.from({ length: 40 }, (_, i) => `old${i}`),
    once = Array.from({ length: 40 }, (_, i) => `new${i}`);
  const a = assemble({
    '2026-12-06': W(old),
    '2026-12-13': W([...old, ...once]),
    '2026-12-20': W([...old.slice(0, 30), ...once.slice(0, 10), 'z']),
  });
  assert.deepEqual([a.cell.w1.rate, a.cell.w2.rate], [25, 75]);
  assert.equal(a.odds({ w: 2, n: 2, f: true }).rate, 75);
  assert.equal(a.sellers['a.kr'].gone.length, 40);
  assert.equal(a.sellers['a.kr'].fresh, 1);
  assert.equal(assemble({ '2026-12-13': W(['x']), '2026-12-20': W(['x']) }).odds({ w: 2, n: 2, f: true }), null);
});
test('지난 주 대신 온 이번 주 자료는 세지 않는다', () => {
  const same = Array.from({ length: 12 }, (_, i) => `a${i}`),
    W = (o) => ({ cats: { c: slim(res(o)) } });
  const a = assemble({ '2026-12-06': W(same), '2026-12-13': W(same), '2026-12-20': W(same) });
  assert.equal(a.was, 0);
  assert.ok(a.cats.c.pages.every((p) => p.w === 1 && !p.f));
});
test('움직이는 그림의 압축이 되풀린다', () => {
  const px = Uint8Array.from({ length: 60000 }, (_, i) => (((i * 7919) >> 3) ^ (i >> 5)) & 7),
    code = lzw(px),
    out = [];
  let acc = 0,
    bits = 0,
    at = 0,
    size = 4,
    dict,
    prev = null;
  const reset = () => {
    dict = Array.from({ length: 10 }, (_, i) => [i]);
    size = 4;
    prev = null;
  };
  reset();
  for (;;) {
    while (bits < size) {
      acc |= code[at++] << bits;
      bits += 8;
    }
    const c = acc & ((1 << size) - 1);
    acc >>>= size;
    bits -= size;
    if (c === 8) {
      reset();
      continue;
    }
    if (c === 9) break;
    const e = c < dict.length ? dict[c] : [...prev, prev[0]];
    out.push(...e);
    if (prev && dict.length < 4096) {
      dict.push([...prev, e[0]]);
      if (dict.length === 1 << size && size < 12) size++;
    }
    prev = e;
  }
  assert.deepEqual(Uint8Array.from(out), px);
});
