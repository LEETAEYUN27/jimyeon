// 글 주소에서 지면 주인을 가려냅니다. 블로그는 도메인이 아니라 사람마다 나눕니다.
export function sellerOf(input) {
  let s = String(input || '').trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  let u;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  if (!/^[^.]+(\.[^.]+)+$/.test(host)) return null;
  const seg = u.pathname.split('/').filter(Boolean);
  if (host === 'blog.naver.com' || host === 'm.blog.naver.com') {
    const id = u.searchParams.get('blogId') || (/\.naver$/i.test(seg[0] || '') ? '' : seg[0]);
    return id ? `blog.naver.com/${id.toLowerCase()}` : null;
  }
  if (['brunch.co.kr', 'velog.io', 'medium.com'].includes(host))
    return seg[0]?.startsWith('@') ? `${host}/${seg[0].toLowerCase()}` : null;
  if (host.endsWith('.tistory.com')) return host.replace(/^m\./, '');
  return host.replace(/^(m|mobile|amp)\./, '');
}
const BLOG = /^(blog\.naver\.com|brunch\.co\.kr|velog\.io|medium\.com)\/|\.(tistory|blogspot|wordpress)\.com$/;
export const isBlog = (s) => BLOG.test(s);
export const fileOf = (s) => s.replace(/[^a-z0-9.@_-]/g, (c) => (c === '/' ? '~' : '_'));
