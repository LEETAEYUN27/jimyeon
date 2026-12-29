// 사진을 신문 망점(흑백 점)으로 바꾸고, 지면을 그림 파일로 그립니다. 모두 이 기기 안에서만 처리합니다.
import { day, story } from './paper.js';
export const PW = 128, PH = 80;
const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
export async function toDots(file) {
  const im = await createImageBitmap(file), c = document.createElement('canvas'); c.width = PW; c.height = PH;
  const x = c.getContext('2d', { willReadFrequently: true }), r = Math.max(PW / im.width, PH / im.height);
  x.drawImage(im, (PW - im.width * r) / 2, (PH - im.height * r) / 2, im.width * r, im.height * r);
  const d = x.getImageData(0, 0, PW, PH).data, g = Array.from({ length: PW * PH }, (_, i) => d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11);
  const s = [...g].sort((a, b) => a - b), lo = s[Math.floor(s.length * .03)], hi = Math.max(lo + 1, s[Math.floor(s.length * .97)]); // 어두운 사진도 점이 살도록 밝기를 편다
  const bits = new Uint8Array(PW * PH / 8); g.forEach((v, i) => { if ((v - lo) / (hi - lo) * 64 > BAYER[(Math.floor(i / PW) % 8) * 8 + (i % PW) % 8] + .5) bits[i >> 3] |= 128 >> (i & 7); });
  return btoa(String.fromCharCode(...bits)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
// 점 자료(1칸 1비트, 1.3KB)를 그림으로. 이 크기라 제안서 링크 안에 사진까지 들어갑니다.
export function dotsUrl(b64) {
  if (!/^[\w-]{1700,1710}$/.test(b64 || '')) return '';
  const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/')), c = document.createElement('canvas'); c.width = PW * 4; c.height = PH * 4; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#111315';
  for (let i = 0; i < PW * PH; i++) if (!(s.charCodeAt(i >> 3) & (128 >> (i & 7)))) { x.beginPath(); x.arc((i % PW) * 4 + 2, Math.floor(i / PW) * 4 + 2, 2.3, 0, 7); x.fill(); }
  return c.toDataURL('image/png');
}
export async function draw(o) {
  const W = 1080, H = 1350, M = 56, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), K = '#111315', all = o.p.map(p => p.t + p.s).join('') + o.s + o.b + o.l + '광고시안빈자리측정';
  await Promise.all([document.fonts.load('60px "Black Han Sans"', all), document.fonts.load('400 30px "Gothic A1"', all + story(o.p[0], o.k)), document.fonts.load('800 30px "Gothic A1"', all)]).catch(() => {});
  const head = s => `${s}px "Black Han Sans",sans-serif`, body = (s, w = 400) => `${w} ${s}px "Gothic A1",sans-serif`;
  const lines = (t, w, max = 99) => { const out = []; let l = ''; for (const word of String(t).split(/(?<= )/)) { let q = word; if (x.measureText(l + q).width > w && l) { out.push(l.trim()); l = ''; } while (x.measureText(q).width > w) { let i = q.length; while (x.measureText(q.slice(0, i)).width > w) i--; out.push(q.slice(0, i)); q = q.slice(i); } l += q; } if (l.trim()) out.push(l.trim()); if (out.length > max) { out.length = max; out[max - 1] = out[max - 1].replace(/.$/, '…'); } return out; };
  const put = (t, px, py, w, lh, max) => { const a = lines(t, w, max); a.forEach((l, i) => x.fillText(l, px, py + i * lh)); return py + a.length * lh; };
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = K; x.textBaseline = 'top';
  x.fillRect(M, 48, W - 2 * M, 8); x.font = body(24, 600); x.fillText(`${day(o.k)} 측정`, M, 72); x.textAlign = 'right'; x.fillText('AI가 인용한 지면', W - M, 72); x.textAlign = 'center';
  let fs = 74; do x.font = head(fs--); while (x.measureText(o.s).width > W - 2 * M && fs > 24); x.fillText(o.s, W / 2, 112); x.textAlign = 'left'; x.fillRect(M, 206, W - 2 * M, 3);
  x.font = head(66); let y = put(o.p[0].t, M, 236, W - 2 * M, 78, 3) + 16;
  const strip = o.y === 'bottom', bw = strip ? W - 2 * M : 560, bh = strip ? 300 : 560, bx = strip ? M : W - M - bw, by = strip ? H - 100 - bh : y;
  x.font = body(24, 800); x.fillText(lines(o.mix ? `${o.p[0].s}, ${o.p[0].cn}` : o.p[0].cn, W - 2 * M - (strip ? 0 : bw + 32), 1)[0], M, y); x.font = body(27); const ty = put(story(o.p[0], o.k), M, y + 42, strip ? W - 2 * M : W - 2 * M - bw - 32, 41);
  // 광고
  x.fillStyle = K; x.fillRect(bx, by, bw, bh); x.fillStyle = '#fff'; x.font = body(20, 600); x.fillText('광고', bx + 20, by + 16);
  const im = o.pic && await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = o.pic; });
  let tx = bx + 24, tw = bw - 48, top = by + 60; if (im) { const iw = strip ? 400 : bw - 48, ih = strip ? 225 : 300; x.save(); x.beginPath(); const px = bx + 24, py = by + 50; x.rect(px, py, iw, ih); x.clip(); const r = Math.max(iw / im.width, ih / im.height); x.drawImage(im, px + (iw - im.width * r) / 2, py + (ih - im.height * r) / 2, im.width * r, im.height * r); x.restore(); if (strip) { tx += iw + 24; tw -= iw + 24; } else top = py + ih + 16; }
  fs = im ? 84 : 120; do x.font = head(fs--); while (x.measureText(o.b || '빈 광고 자리').width > tw && fs > 26); x.fillText(o.b || '빈 광고 자리', tx, top); x.font = body(30); put(o.l || '', tx, top + fs + 22, tw, 42, im ? 2 : 4);
  // 다른 글
  y = Math.max(ty, strip ? 0 : by + bh) + 30; x.fillStyle = K; const more = o.p.slice(1, 4), end = strip ? by : H - 90, cw = (W - 2 * M - 28 * (more.length - 1)) / (more.length || 1);
  if (more.length && end - y > 150) { x.fillRect(M, y, W - 2 * M, 3); more.forEach((p, i) => { const px = M + i * (cw + 28); x.font = head(32); const n = put(p.t, px, y + 22, cw, 42, Math.min(3, Math.floor((end - y - 90) / 42))); x.font = body(21); if (n + 40 < end) put(story(p, o.k, i + 1), px, n + 10, cw, 32, Math.floor((end - n - 20) / 32)); }); }
  x.font = body(22, 600); x.fillText('광고를 앉혀 본 시안입니다. 실제로 실린 광고가 아닙니다.', M, H - 58); x.textAlign = 'right'; x.fillText('출처: GenRank.com', W - M, H - 58);
  return new Promise(r => c.toBlob(r, 'image/png'));
}
