// 움직이는 지면을 GIF로 묶습니다. 첫 장은 지면 전체, 다음 장부터는 광고 사진 자리만 담아 가볍습니다.
const RAMP = [17, 51, 85, 119, 153, 187, 221, 255]; // 먹부터 종이까지 여덟 단계
export const levels = (d) => {
  const out = new Uint8Array(d.length / 4);
  for (let i = 0; i < out.length; i++) out[i] = Math.max(0, Math.min(7, Math.round((d[i * 4 + 1] - 17) / 34)));
  return out;
};
export function lzw(px, min = 3) {
  const out = [],
    clear = 1 << min,
    end = clear + 1;
  let size = min + 1,
    next = end + 1,
    map = new Map(),
    acc = 0,
    bits = 0;
  const put = (c) => {
    acc |= c << bits;
    bits += size;
    while (bits > 7) {
      out.push(acc & 255);
      acc >>>= 8;
      bits -= 8;
    }
  };
  put(clear);
  let cur = px[0];
  for (let i = 1; i < px.length; i++) {
    const key = (cur << 8) | px[i],
      hit = map.get(key);
    if (hit !== undefined) {
      cur = hit;
      continue;
    }
    put(cur);
    if (next < 4096) {
      map.set(key, next++);
      if (next - 1 === 1 << size && size < 12) size++;
    } else {
      put(clear);
      map = new Map();
      size = min + 1;
      next = end + 1;
    }
    cur = px[i];
  }
  put(cur);
  if (next === 1 << size && size < 12) size++;
  put(end);
  if (bits) out.push(acc & 255);
  return out;
}
export function gif(W, H, frames, cs = 13) {
  const parts = [],
    u16 = (n) => [n & 255, n >> 8],
    push = (a) => parts.push(Uint8Array.from(a));
  push([
    71,
    73,
    70,
    56,
    57,
    97,
    ...u16(W),
    ...u16(H),
    0xf2,
    0,
    0,
    ...RAMP.flatMap((v) => [v, v, v]),
    0x21,
    0xff,
    11,
    ...[...'NETSCAPE2.0'].map((c) => c.charCodeAt(0)),
    3,
    1,
    0,
    0,
    0,
  ]);
  for (const f of frames) {
    push([0x21, 0xf9, 4, 4, ...u16(cs), 0, 0, 0x2c, ...u16(f.x), ...u16(f.y), ...u16(f.w), ...u16(f.h), 0, 3]);
    f.code ??= lzw(f.px);
    for (let i = 0; i < f.code.length; i += 255) {
      const s = f.code.slice(i, i + 255);
      push([s.length, ...s]);
    }
    push([0]);
  }
  push([0x3b]);
  return new Blob(parts, { type: 'image/gif' });
}
