// 시연과 안내 그림에 쓰는 커피잔. 남의 사진과 영상을 쓰지 않으려고 직접 그리고 움직입니다.
const { execFileSync } = require('node:child_process'),
  fs = require('node:fs');
const steam = (t) =>
  [250, 320, 385]
    .map((x, k) => {
      let d = '';
      for (let y = 0; y <= 110; y += 5)
        d += `${y ? 'L' : 'M'}${(x + Math.sin(y / 16 + t * 2 * Math.PI + k * 2) * (5 + y / 9)).toFixed(1)} ${118 - y}`;
      return `<path d="${d}" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>`;
    })
    .join('');
const art = (t) =>
  `<svg width="640" height="400"><defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="#777"/><stop offset="1" stop-color="#2c2c2c"/></linearGradient><linearGradient id="b"><stop stop-color="#fff"/><stop offset=".55" stop-color="#ddd"/><stop offset="1" stop-color="#666"/></linearGradient><radialGradient id="c"><stop stop-color="#6b6b6b"/><stop offset="1" stop-color="#111"/></radialGradient></defs><rect width="640" height="400" fill="url(#a)"/><ellipse cx="330" cy="352" rx="230" ry="34" fill="#1a1a1a"/><ellipse cx="310" cy="338" rx="215" ry="34" fill="#f2f2f2"/><path d="M455 175c95-22 105 105-22 108" fill="none" stroke="#bbb" stroke-width="24"/><path d="M155 140h310c0 110-55 190-155 190S155 250 155 140z" fill="url(#b)"/><ellipse cx="310" cy="140" rx="155" ry="38" fill="#fff"/><ellipse cx="310" cy="143" rx="138" ry="29" fill="url(#c)"/>${steam(t)}</svg>`;
module.exports = async (ctx, out) => {
  const p = await ctx.newPage();
  await p.setViewportSize({ width: 640, height: 400 });
  await p.setContent(`<body style="margin:0">${art(0)}`);
  await p.screenshot({ path: out });
  await p.close();
  return out;
};
// 가짜 카메라에 물릴 1.6초 영상
module.exports.film = async (ctx, out) => {
  const p = await ctx.newPage(),
    dir = fs.mkdtempSync('/tmp/cup-');
  await p.setViewportSize({ width: 640, height: 400 });
  for (let i = 0; i < 24; i++) {
    await p.setContent(`<body style="margin:0">${art(i / 24)}`);
    await p.screenshot({ path: `${dir}/${String(i).padStart(2, '0')}.png` });
  }
  await p.close();
  execFileSync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-framerate',
    '15',
    '-i',
    `${dir}/%02d.png`,
    '-q:v',
    '3',
    '-pix_fmt',
    'yuvj420p',
    out,
  ]);
  return out;
};
