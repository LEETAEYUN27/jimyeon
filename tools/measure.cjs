// 휴대폰 화면을 실제로 재서 README의 표에 적을 값을 냅니다
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'),
  B = process.env.B || 'http://localhost:4173/jimyeon';
(async () => {
  const b = await chromium.launch();
  for (const width of [320, 360, 390, 430]) {
    const c = await b.newContext({ viewport: { width, height: 844 }, hasTouch: true, isMobile: true, ignoreHTTPSErrors: true }),
      p = await c.newPage();
    for (const path of [
      '/',
      '/s/esquirekorea.co.kr/',
      '/b/%EC%96%B4%EC%84%BC%ED%8B%B1-%EB%B0%94%EB%B2%84%EC%83%B5/',
      '/c/',
      '/w/2026-12-06/',
      '/how/',
    ]) {
      await p.addInitScript(() => {
        window.cls = 0;
        new PerformanceObserver((l) =>
          l.getEntries().forEach((e) => {
            if (!e.hadRecentInput) window.cls += e.value;
          }),
        ).observe({ type: 'layout-shift', buffered: true });
      });
      await p.goto(B + path, { waitUntil: 'networkidle' });
      console.log(
        width,
        decodeURI(path),
        JSON.stringify(
          await p.evaluate(() => {
            const lum = (c) => {
                const v = c.map((x) => ((x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
                return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
              },
              rgb = (s) => s.match(/[\d.]+/g).map(Number);
            const bg = (e) => {
              for (; e; e = e.parentElement) {
                const c = rgb(getComputedStyle(e).backgroundColor);
                if (c.length < 4 || c[3] > 0.9) return c.slice(0, 3);
              }
              return [255, 255, 255];
            };
            let low = 21,
              small = 99;
            for (const e of document.querySelectorAll('main *, header *, footer *')) {
              if (
                ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) ||
                !e.getClientRects().length ||
                e.closest('.hid,noscript')
              )
                continue;
              const s = getComputedStyle(e),
                a = lum(rgb(s.color).slice(0, 3)),
                z = lum(bg(e)),
                k = (Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05);
              low = Math.min(low, k);
              small = Math.min(small, parseFloat(s.fontSize));
            }
            const tap = [
              ...document.querySelectorAll(
                'button,input:not([type=file]):not([type=checkbox]),select,nav a,.names a,.issues a,.ads li>a,.ph,summary,.cats a',
              ),
            ]
              .filter((e) => e.getClientRects().length)
              .map((e) => [Math.round(e.getBoundingClientRect().height), e.className || e.textContent.slice(0, 12)])
              .sort((a, b) => a[0] - b[0])[0];
            const ad = document.querySelector('.ad')?.getBoundingClientRect();
            return {
              overflow: document.documentElement.scrollWidth - innerWidth,
              contrast: +low.toFixed(1),
              minFont: small,
              minTap: tap,
              cls: +window.cls.toFixed(3),
              adBottom: ad && Math.round(ad.bottom + scrollY),
            };
          }),
        ),
      );
    }
    await c.close();
  }
  await b.close();
})();
