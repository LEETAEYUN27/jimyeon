// 시연 영상 찍기: node src/build.mjs, node src/serve.mjs 뒤에 node tools/demo.cjs (playwright, ffmpeg 필요)
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'),
  cup = require('./cup.cjs');
const { execFileSync } = require('node:child_process');
const past = require('./past.cjs');
const B = 'http://localhost:4173/jimyeon',
  OUT = process.env.OUT || 'demo.mp4',
  S = 'esquirekorea.co.kr';
(async () => {
  const b0 = await chromium.launch(),
    reel = await cup.film(await b0.newContext(), '/tmp/cup.mjpeg');
  await b0.close();
  const b = await chromium.launch({
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${reel}`],
  });
  const c = await b.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: '/tmp/demo', size: { width: 1280, height: 720 } },
    ignoreHTTPSErrors: true,
    permissions: ['clipboard-read', 'clipboard-write', 'camera'],
  });
  const p = await c.newPage(),
    t0 = Date.now(),
    wait = (ms) => p.waitForTimeout(ms);
  const say = async (t, ms) => {
    await p.evaluate((t) => {
      let e = document.getElementById('cap');
      if (!e) {
        e = document.createElement('div');
        e.id = 'cap';
        e.style.cssText =
          'position:fixed;left:0;right:0;bottom:0;z-index:99;background:#d3211b;color:#fff;font:600 27px/1.45 "Gothic A1",sans-serif;padding:14px 64px;word-break:keep-all';
        document.body.append(e);
      }
      e.textContent = t;
    }, t);
    await wait(ms);
  };
  const to = async (sel, off = 20) => {
    await p.evaluate(
      ([s, o]) => {
        const e = document.querySelector(s);
        scrollTo({ top: e.getBoundingClientRect().top + scrollY - o, behavior: 'smooth' });
      },
      [sel, off],
    );
    await wait(1000);
  };
  await p.goto(B + '/', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  const cut = (Date.now() - t0) / 1000;
  await say('AI가 이번 주에 근거로 인용한 글로 짠 신문입니다. 광고 자리 하나가 비어 있습니다.', 4500);
  await p.locator('#front input.b').click();
  await say('빈자리에 브랜드 이름을 적습니다.', 700);
  await p.locator('#front input.b').pressSequentially('성수동 커피집', { delay: 150 });
  await wait(900);
  await p.locator('#front textarea.l').click();
  await p.locator('#front textarea.l').pressSequentially('아침 7시에 엽니다', { delay: 90 });
  await wait(900);
  await say('카메라를 켜면 광고 자리가 그대로 신문 망점이 됩니다.', 500);
  await p.click('#front .shoot');
  await p.waitForSelector('#front .ad.live img');
  await wait(3200);
  await p.click('#front .shoot');
  await p.waitForSelector('#front .ad:not(.live) img');
  await say('찍으면 광고가 움직이는 신문이 됩니다. 찍은 장면은 기기 밖으로 나가지 않습니다.', 5000);
  {
    const [d] = await Promise.all([p.waitForEvent('download'), p.locator('.press .acts button').first().click()]);
    await d.saveAs('public/img/moving.gif');
  }
  await say('메신저로 보낼 수 있게 움직이는 그림 파일로도 받습니다.', 2500);
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'smooth' }));
  await say('이제 내 글로 짭니다. 언론사나 블로그 주소를 넣습니다.', 1500);
  await p.locator('#q').pressSequentially(S, { delay: 90 });
  await wait(700);
  await p.click('#find button');
  await p.waitForURL('**/s/**');
  await p.waitForSelector('.seats');
  await say('AI가 인용한 내 글만으로 한 면이 짜였습니다. 기사마다 몇 번, 몇 주째 인용됐는지 적힙니다.', 5000);
  await to('#maker', 420);
  await say('같은 분야 AI 답에 나오지만 3위 안에는 못 든 곳입니다. 누르면 광고 자리에 앉습니다.', 2500);
  for (const i of [1, 3, 0]) {
    await p.locator('.seats button').nth(i).click();
    await wait(1300);
  }
  await p.locator('#page textarea.l').click();
  await p.locator('#page textarea.l').pressSequentially('첫 방문 예약 받습니다', { delay: 80 });
  await wait(700);
  await to('.form', 260);
  await say('자리, 기간, 금액을 정합니다.', 600);
  await p.locator('.form input').nth(0).pressSequentially('300000', { delay: 90 });
  await p.locator('.form input').nth(1).pressSequentially('ad@example.com', { delay: 50 });
  await wait(600);
  await p.locator('#maker .acts button').first().click();
  await say('지면을 링크로 복사합니다. 메일, 그림 파일, 인쇄로도 보냅니다.', 3200);
  const u = await p.evaluate(() => navigator.clipboard.readText());
  await p.goto('about:blank');
  await p.goto(u);
  await p.waitForSelector('.sheet');
  await say('브랜드 담당자가 링크를 열면, 자기 광고가 이미 앉아 있는 신문이 펼쳐집니다.', 3000);
  await to('.paper', 10);
  await wait(3000);
  await to('.sheet', 60);
  await say('조건과 광고 표시 약속도 함께 갑니다. 화면은 예시이고 실제 매체가 보낸 제안이 아닙니다.', 5000);
  await p.goto(B + '/', { waitUntil: 'networkidle' });
  await p.evaluate((o) => localStorage.setItem('jimyeon-sent', JSON.stringify([o])), await past());
  await p.goto('about:blank');
  await p.goto(B + '/', { waitUntil: 'networkidle' });
  await say('3주 전에 보낸 지면이라고 해 보겠습니다. 다시 오면 그 글들이 아직 인용되는지부터 나옵니다.', 4500);
  await p.locator('#ledger button').first().click();
  await say('이번 주 소식을 복사해 광고 기간 동안 브랜드에 보냅니다.', 3000);
  await p.locator('#ledger a').first().click();
  await p.waitForSelector('.trail');
  await to('.after', 30);
  await say('보낸 링크에도 주마다 칸이 늘어납니다. 숫자는 그 주에 AI가 인용한 횟수입니다.', 5500);
  await p.goto(B + '/', { waitUntil: 'networkidle' });
  await to('.duel', 20);
  await say('AI가 기사보다 블로그를 더 많이 인용한 분야가 537곳 가운데 421곳이었습니다. 점 하나가 분야 하나입니다.', 5500);
  await to('.fact', 20);
  await say('어떤 글이 다음 주에도 남는지도 세었습니다. 오래 버틴 글일수록 잘 남습니다.', 5500);
  await to('.market', 20);
  await say('매주 화요일 새 호가 나오고, 팔 만한 자리도 바뀝니다.', 4500);
  await p.locator('.market .ads li > a').nth(6).click();
  await p.waitForSelector('#maker .form');
  await say('자리를 누르면 그 글이 머리기사인 지면이 펴집니다. 출처: GenRank.com', 5000);
  await c.close();
  const f = await p.video().path();
  await b.close();
  execFileSync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-ss',
    String(cut),
    '-i',
    f,
    '-c:v',
    'libx264',
    '-crf',
    '20',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    OUT,
  ]);
  console.log(OUT);
})();
