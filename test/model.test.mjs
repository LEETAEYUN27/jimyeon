import test from 'node:test'; import assert from 'node:assert/strict';
import { sellerOf, fileOf } from '../public/js/seller.js'; import { slim, assemble } from '../src/model.mjs';
test('지면 주인', () => {
  assert.equal(sellerOf('https://m.blog.naver.com/PostView.naver?blogId=Abc&logNo=1'), 'blog.naver.com/abc');
  assert.equal(sellerOf('blog.naver.com/abc/22'), 'blog.naver.com/abc'); assert.equal(sellerOf('blog.naver.com'), null);
  assert.equal(sellerOf('www.example.co.kr/a?b=1'), 'example.co.kr'); assert.equal(sellerOf('brunch.co.kr/@kim/3'), 'brunch.co.kr/@kim');
  assert.equal(sellerOf('그냥 글자'), null); assert.equal(sellerOf('../../etc'), null); assert.equal(fileOf('brunch.co.kr/@kim'), 'brunch.co.kr~@kim');
});
const res = (urls, type = 'media') => ({ category: { name_ko: '분야' }, answers: [{ answers: 6 }], domains: [{ domain: 'a.kr', type, urls: urls.map(u => ({ url: `https://a.kr/${u}`, title: u, responses: 2 })) }] });
test('연속 인용 주', () => {
  const W = o => ({ cats: { c: slim(res(o)) } });
  const a = assemble({ '2026-12-06': W(['x', 'y']), '2026-12-13': W(['x']), '2026-12-20': W(['x', 'y']) });
  assert.deepEqual(a.cats.c.pages.map(p => [p.t, p.w]), [['x', 3], ['y', 1]]); assert.deepEqual([a.was, a.stay], [1, 1]); assert.equal(a.sellers['a.kr'].n, 4);
  assert.equal(assemble({ '2026-12-06': W(['x']), '2026-12-20': W(['x']) }).cats.c.pages[0].w, 1);
  assert.equal(slim(res(['x'], 'shopping')).pages.length, 0); assert.equal(assemble({}), null);
});
