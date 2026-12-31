// README의 휴대폰 그림과 공유 그림(og.png) 만들기
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'),
  cup = require('./cup.cjs'),
  B = 'http://localhost:4173/jimyeon';
(async () => {
  const b0 = await chromium.launch(),
    reel = await cup.film(await b0.newContext(), '/tmp/cup.mjpeg');
  await b0.close();
  const b = await chromium.launch({
      args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${reel}`],
    }),
    c = await b.newContext({
      viewport: { width: 390, height: 844 },
      ignoreHTTPSErrors: true,
      permissions: ['clipboard-read', 'clipboard-write', 'camera'],
    }),
    pic = await cup(c, '/tmp/cup.png'),
    p = await c.newPage(),
    out = [];
  const shot = async () => out.push((await p.screenshot()).toString('base64')),
    top = (s) => p.evaluate((s) => document.querySelector(s).scrollIntoView(), s);
  await p.goto(B + '/', { waitUntil: 'networkidle' });
  await shot();
  await p.fill('#front input.b', '성수동 커피집');
  await p.fill('#front textarea.l', '아침 7시에 엽니다');
  await p.click('#front .shoot');
  await p.waitForSelector('#front .ad.live img');
  await p.waitForTimeout(500);
  await top('#front');
  await shot();
  await p.goto(B + '/', { waitUntil: 'networkidle' });
  await top('.market');
  await shot();
  await p.goto(B + '/s/esquirekorea.co.kr/', { waitUntil: 'networkidle' });
  await p.waitForSelector('.seats');
  await p.locator('.seats button').first().click();
  await p.locator('.form select').first().selectOption('article');
  await top('#page');
  await p.waitForTimeout(500);
  await shot();
  await p.evaluate((o) => localStorage.setItem('jimyeon-sent', JSON.stringify([o])), await require('./past.cjs')());
  await p.goto(B + '/', { waitUntil: 'networkidle' });
  await shot();
  await p.locator('#ledger a').first().click();
  await p.waitForSelector('.trail');
  await top('.after');
  await shot();
  await p.setViewportSize({ width: 2440, height: 844 });
  await p.setContent(
    `<body style="margin:0;display:flex;gap:20px;background:#c9d3d5">${out.map((x) => `<img width="390" src="data:image/png;base64,${x}">`).join('')}`,
  );
  await p.screenshot({ path: 'docs/mobile.png' });
  const w = await c.newPage();
  await w.addInitScript(() => localStorage.clear());
  await w.setViewportSize({ width: 1200, height: 630 });
  await w.goto(B + '/', { waitUntil: 'networkidle' });
  await w.fill('#front input.b', '성수동 커피집');
  await w.fill('#front textarea.l', '아침 7시에 엽니다');
  await w.setInputFiles('#front input[type=file]', pic);
  await w.waitForSelector('#front .ad img');
  await w.evaluate(() => {
    document.activeElement.blur();
    document.querySelector('.mine').remove();
    document.querySelector('.hero').style.minHeight = '640px';
    scrollTo(0, 0);
  });
  await w.screenshot({ path: 'public/img/og.png' });
  await b.close();
})();
