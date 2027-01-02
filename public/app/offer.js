import { load } from './load.js';
import { paper, day, trail, fate, TYPES } from './paper.js';
import { open, linkOf, note, follow, reminder } from './track.js';
import { toDots, dotsUrl, dither, draw, moving, play, fromVideo, pause, GAP } from './ink.js';
const base = document.body.dataset.base,
  $ = (s, r = document) => r.querySelector(s);
const h = (tag, p = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), p);
  e.append(...kids.filter((k) => k != null && k !== ''));
  return e;
};
const won = (n) => Number(n).toLocaleString('ko-KR') + '원',
  GR = 'https://www.genrank.com/ko-kr';
const eun = (t) => {
  const c = t.charCodeAt(t.length - 1) - 44032;
  return c >= 0 && c < 11172 ? t + (c % 28 ? '은' : '는') : `${t} 브랜드는`;
};

function letter(o) {
  const n = o.p.reduce((a, p) => a + p.n, 0),
    best = o.p.filter((p) => p.o != null).sort((a, b) => b.o - a.o)[0],
    long = Math.max(...o.p.map((p) => p.w));
  return h(
    'section',
    { className: 'sheet' },
    h('h2', { textContent: '제안 내용' }),
    h('p', {
      textContent: `${day(o.k)} 측정에서 AI 서비스들이 ${o.s}의 글 ${o.p.length}편을 ${n}회 인용했습니다.${long > 1 ? ` 가장 오래된 글은 ${long}주 연속입니다.` : ''}${best ? ` 지난주에 「${best.t}」만큼 오래, 자주 인용된 글은 100편 가운데 ${best.o}편꼴로 이번 주에도 인용됐습니다.` : ''}${o.g ? ` ${eun(o.b)} 「${o.c}」 질문의 AI 답에 이미 이름이 나옵니다.` : ''}`,
    }),
    o.g
      ? h(
          'p',
          { className: 'src' },
          h('a', { href: `${GR}/e/${encodeURIComponent(o.g)}`, textContent: `GenRank.com에서 ${o.b} 순위 보기` }),
        )
      : '',
    h(
      'dl',
      {},
      ...[
        ['광고 자리', `${TYPES[o.y] || TYPES.banner} (광고 표시)`],
        ['기간', `${o.m}주`],
        ['금액', o.v ? `${won(o.v)} (부가세 별도)` : '협의'],
        ['문의', o.e || '지면 주인에게 직접'],
      ].flatMap(([a, b]) => [h('dt', { textContent: a }), h('dd', { textContent: b })]),
    ),
    h('p', {
      className: 'src',
      textContent:
        '모든 광고에 광고 표시를 합니다. AI가 앞으로도 이 글을 인용하거나 브랜드를 추천한다고 보장하지 않습니다. 출처: GenRank.com',
    }),
  );
}
async function saveImage(o, msg) {
  msg.textContent = '지면을 그리고 있습니다.';
  try {
    const mv = o.mv?.length === 6,
      f = new File([await (mv ? moving(o) : draw(o))], `지면_${o.b || '빈자리'}.${mv ? 'gif' : 'png'}`, {
        type: mv ? 'image/gif' : 'image/png',
      });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) {
      await navigator.share({ files: [f] });
      msg.textContent = '';
      return;
    }
    const u = URL.createObjectURL(f);
    h('a', { href: u, download: f.name }).click();
    setTimeout(() => URL.revokeObjectURL(u), 9000);
    msg.textContent = mv ? '움직이는 그림(GIF)으로 저장했습니다.' : '그림 파일로 저장했습니다.';
  } catch (e) {
    msg.textContent = e.name === 'AbortError' ? '' : '그림을 만들지 못했습니다. 화면을 캡처해 주세요.';
  }
}
// 지면에 광고를 앉히는 자리. 첫 화면과 매체 쪽이 함께 씁니다.
function desk(box, o, change = () => {}) {
  const wire = () => {
    const a = $('.ad', box),
      b = $('input.b', a),
      l = $('textarea.l', a),
      f = $('input[type=file]', a),
      tag = $('.tag', a);
    const typed = () => {
      o.b = b.value.trim();
      o.l = l.value.trim();
      a.classList.toggle('on', !!o.b);
      a.style.setProperty('--n', Math.max(4, (b.value || b.placeholder).length));
      tag.textContent = o.b ? '광고' : '빈 광고 자리';
      change();
    };
    b.oninput = () => {
      o.g = '';
      typed();
    };
    l.oninput = typed;
    f.onchange = async () => {
      if (!f.files[0]) return;
      try {
        const x = f.files[0];
        o.mv = x.type.startsWith('video/') ? await fromVideo(x) : undefined;
        o.i = o.mv ? o.mv[0] : await toDots(x);
        o.pic = dotsUrl(o.i);
        render();
        change();
      } catch {
        $('.ph span', a).textContent = '열 수 없는 사진입니다. 다른 사진 넣기';
      }
    };
    const s = $('.shoot', a);
    if (!navigator.mediaDevices?.getUserMedia) s.remove();
    else s.onclick = () => shoot(a, s);
  };
  // 카메라를 켜면 광고 자리가 그대로 망점 화면이 됩니다. 찍은 여섯 장면은 이 기기를 떠나지 않습니다.
  const shoot = async (a, s) => {
    let st;
    s.disabled = true;
    s.textContent = '카메라를 켜는 중';
    try {
      st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 640 } } });
    } catch {
      s.disabled = false;
      s.textContent = '카메라를 쓸 수 없습니다. 다시 누르기';
      return;
    }
    const v = Object.assign(document.createElement('video'), { muted: true, playsInline: true, srcObject: st }),
      tone = {},
      take = [];
    let on = 0,
      live = true;
    try {
      await v.play();
      let im = $('img', a);
      if (!im) {
        im = h('img', { alt: '카메라에 비친 모습' });
        $('.tag', a).after(im);
      }
      a.classList.add('on', 'live');
      s.disabled = false;
      s.textContent = '찍기';
      s.onclick = () => {
        on = 1;
        s.disabled = true;
        s.textContent = '찍는 중';
      };
      s.focus({ preventScroll: true });
      const end = Date.now() + 9e4;
      while (live && a.isConnected && take.length < 6 && Date.now() < end) {
        const d = dither(v, tone);
        im.src = dotsUrl(d);
        if (on) take.push(d);
        await pause(GAP);
      }
    } finally {
      live = false;
      st.getTracks().forEach((t) => t.stop());
    }
    if (!a.isConnected) return;
    if (take.length === 6) {
      o.mv = take;
      o.i = take[0];
      o.pic = dotsUrl(o.i);
    }
    render();
    change();
  };
  const render = () => {
    box.innerHTML = paper(o, true);
    wire();
    play(box, o);
  };
  render();
  return {
    render,
    seat: (name, slug, c) => {
      Object.assign(o, { b: name.slice(0, 16), g: slug || '', c });
      render();
      $('.ad', box).classList.add('drop');
      change();
    },
  };
}
const seats = (list, d, title) => {
  const box = h('div', { className: 'seats' }, h('p', { textContent: title }));
  list.forEach((b) =>
    box.append(h('button', { type: 'button', textContent: b.name, onclick: () => d.seat(b.name, b.slug, b.c) })),
  );
  return box;
};

// 휴대폰에서는 광고가 앉으면 보내기 단추가 화면 아래에 따라다닙니다
function bar(label, act) {
  const say = h('span', { role: 'status' }),
    go = h('button', { type: 'button', textContent: label, onclick: () => act(say) }),
    el = h('div', { className: 'bar', hidden: true }, go, say);
  document.body.append(el);
  return (o) => {
    el.hidden = !o.b;
    document.body.classList.toggle('has-bar', !!o.b);
  };
}

const home = $('#front');
if (home) {
  const o = JSON.parse($('#front-data').textContent),
    msg = h('p', { role: 'status', className: 'src' }),
    float = bar('지면 그림으로 받기', (say) => saveImage(o, say)),
    d = desk(home, o, () => float(o));
  home.after(
    seats(
      o.buyers,
      d,
      o.hint ? '눌러서 광고 자리에 앉혀 보세요.' : `「${o.p[0].cn}」 AI 답에 나오지만 3위 안에는 못 든 곳을 눌러 앉혀 보세요.`,
    ),
    h(
      'div',
      { className: 'acts' },
      h('button', { type: 'button', textContent: '지면 그림으로 받기', onclick: () => saveImage(o, msg) }),
    ),
    msg,
  );
}

async function maker(file) {
  const box = $('#maker');
  const wait = h('p', { className: 'empty', role: 'status', textContent: '지면 자료를 불러오고 있습니다.' });
  box.append(wait);
  const r = await load(`${base}/d/${encodeURIComponent(file)}.json`, (t) => {
    wait.textContent = t;
  });
  if (r.error) {
    wait.textContent = `${r.text} `;
    wait.append(h('button', { type: 'button', textContent: '다시 불러오기', onclick: () => location.reload() }));
    return;
  }
  wait.remove();
  const d = r.data;
  try {
    const old = JSON.parse(localStorage.getItem('jimyeon') || '[]').filter((m) => m.f !== file);
    localStorage.setItem('jimyeon', JSON.stringify([{ id: d.id, f: file, week: d.week, n: d.pages.length }, ...old].slice(0, 3)));
  } catch {
    /* 저장이 막혀도 지면은 짭니다 */
  }
  // 매물 광고란에서 고르고 왔으면 그 글을 머리기사로 올립니다
  const want = location.hash.startsWith('#a=') ? decodeURIComponent(location.hash.slice(3)) : '',
    lead = d.pages.findIndex((p) => p.u === want),
    arrange = (p) => (lead < 0 ? p : [...p.filter((x) => x.u === want), ...p.filter((x) => x.u !== want)]);
  const boxes = [...document.querySelectorAll('#slots li')].map((li, i) => {
    const c = h('input', { type: 'checkbox', checked: i === lead || i < (lead > 3 ? 3 : 4) });
    c.setAttribute('aria-label', `${d.pages[i].t} 싣기`);
    li.prepend(c);
    return c;
  });
  const o = {
      s: d.id,
      k: d.week,
      p: arrange(d.pages.filter((_, i) => boxes[i].checked)),
      b: '',
      l: '',
      g: '',
      c: '',
      y: 'banner',
      m: 4,
      v: 0,
      e: '',
    },
    page = $('#page');
  const type = h('select', {}, ...Object.entries(TYPES).map(([v, t]) => h('option', { value: v, textContent: t }))),
    term = h('select', {}, ...[4, 8, 12].map((v) => h('option', { value: v, textContent: `${v}주` })));
  const price = h('input', { inputMode: 'numeric', placeholder: '예: 300000' }),
    mail = h('input', { type: 'email', placeholder: '받을 이메일', autocomplete: 'email' }),
    field = (t, e) => h('label', {}, h('span', { textContent: t }), e);
  const out = h('div'),
    msg = h('p', { role: 'status' }),
    who = h('div');
  const kept = () =>
    note(o)
      ? [
          ' 첫 화면의 장부에도 적어 뒀습니다. ',
          h('a', { href: reminder(o), download: '지면소식.ics', textContent: `${o.m}주 동안 화요일마다 소식 보낼 알림 받기` }),
        ]
      : [];
  const acts = ['지면 링크 복사', '메일로 보내기', '그림으로 받기', '인쇄·PDF'].map((t) =>
    h('button', { type: 'button', textContent: t }),
  );
  const float = bar('지면 링크 복사', async (say) => {
    await acts[0].onclick();
    say.textContent = o.b ? '복사했습니다. 브랜드에 보내세요.' : '';
  });
  const show = () => (out.replaceChildren(letter(o)), float(o)),
    dk = desk(page, o, show);
  const people = () => {
    const seen = new Map();
    for (const p of o.p) for (const b of d.buyers[p.c] || []) if (!seen.has(b.name)) seen.set(b.name, { ...b, c: p.cn });
    const l = [...seen.values()].slice(0, 14);
    who.replaceChildren(
      l.length
        ? seats(l, dk, '이 글의 분야에서 AI 답에 나오지만 3위 안에는 못 든 곳입니다. 누르면 광고 자리에 앉습니다.')
        : h('p', {
            className: 'src',
            textContent: '이 글들의 분야에는 광고주 후보 목록이 없습니다. 브랜드 이름을 광고 자리에 직접 적어 주세요.',
          }),
    );
  };
  boxes.forEach((b) =>
    b.addEventListener('change', () => {
      const p = d.pages.filter((_, i) => boxes[i].checked);
      if (!p.length) {
        b.checked = true;
        msg.textContent = '글을 하나는 남겨 주세요.';
        return;
      }
      o.p = arrange(p).slice(0, 12);
      dk.render();
      people();
      show();
    }),
  );
  type.oninput = () => {
    o.y = type.value;
    dk.render();
    show();
  };
  term.oninput = () => {
    o.m = +term.value;
    show();
  };
  price.oninput = () => {
    o.v = +price.value.replace(/\D/g, '') || 0;
    show();
  };
  mail.oninput = () => {
    o.e = mail.value.trim();
    show();
  };
  acts[0].onclick = async () => {
    try {
      await navigator.clipboard.writeText(linkOf(o, true));
      msg.replaceChildren(
        '복사했습니다. 적은 이메일과 금액, 사진도 링크에 들어 있으니 보낼 곳에만 주세요.',
        o.mv ? ' 움직이는 사진이 든 링크는 길어서 메신저에서는 잘릴 수 있습니다. 그때는 「그림으로 받기」의 GIF를 보내세요.' : '',
        ...kept(),
      );
    } catch {
      msg.replaceChildren(
        '복사가 막혀 있습니다. 이 주소를 길게 눌러 복사하세요: ',
        h('a', { href: linkOf(o, true), textContent: '지면 제안서' }),
      );
    }
  };
  acts[1].onclick = () => {
    msg.replaceChildren(o.i ? '메일 주소가 길어져 사진은 뺐습니다. 사진까지 보내려면 링크를 복사해 붙여 주세요.' : '', ...kept());
    location.href = `mailto:?subject=${encodeURIComponent(`[지면 제안] ${o.b ? `${o.b} 광고를 앉혀 본 지면입니다` : `AI가 인용한 ${o.p[0].cn} 글`}`)}&body=${encodeURIComponent(`안녕하세요. ${o.s}입니다.\n\nAI 답이 근거로 인용한 저희 글 옆에 광고를 앉혀 본 지면을 보내 드립니다.\n\n${linkOf(o)}`)}`;
  };
  acts[2].onclick = () => saveImage(o, msg);
  acts[3].onclick = () => print();
  box.append(
    who,
    h(
      'div',
      { className: 'form' },
      field('광고 자리', type),
      field('기간', term),
      field('금액(원)', price),
      field('문의 이메일', mail),
    ),
    h('div', { className: 'acts' }, ...acts),
    msg,
    out,
  );
  people();
  show();
}
const main = $('main[data-seller]'),
  view = $('#view');
if (main) maker(main.dataset.seller);
if (view) {
  try {
    const o = open(location.hash.slice(1));
    if (!o.p?.length || !/^\d{4}-\d\d-\d\d$/.test(o.k)) throw 0;
    o.pic = dotsUrl(o.i);
    if (!TYPES[o.y]) o.y = 'banner';
    const msg = h('p', { role: 'status' }),
      pg = h('div');
    pg.innerHTML = paper(o);
    play(pg, o);
    view.replaceChildren(
      h('h1', {
        className: 'small',
        textContent: o.b ? `${o.b} 광고를 이 지면에 앉혀 봤습니다` : '이 지면의 광고 자리가 비어 있습니다',
      }),
      h('p', {
        className: 'sum',
        textContent: `${o.s}에서 보낸 지면 제안입니다. 기사는 모두 이번 측정에서 AI가 답의 근거로 인용한 글입니다.`,
      }),
      pg,
      letter(o),
      h(
        'div',
        { className: 'acts' },
        h('button', { type: 'button', textContent: '그림으로 받기', onclick: () => saveImage(o, msg) }),
        h('button', { type: 'button', textContent: '인쇄·PDF', onclick: () => print() }),
      ),
      msg,
    );
    const box = h(
      'section',
      { className: 'after' },
      h('h2', { textContent: '이 지면은 지금' }),
      h('p', { textContent: '주별 기록을 불러오는 중입니다.' }),
    );
    view.querySelector('.sheet').after(box);
    follow(o)
      .then((t) => {
        const later = t.weeks.filter((w) => w > o.k).length,
          tb = h('div');
        tb.innerHTML = trail(t.rows, t.weeks, o.k);
        box.replaceChildren(
          h('h2', { textContent: later ? `보낸 뒤 ${later}주, 이 지면은 지금` : '이 지면은 지금' }),
          h('p', {
            textContent: later
              ? fate(t.rows)
              : '이번 주 측정으로 짠 지면입니다. 다음 측정이 나오면 여기에 칸이 하나씩 늘어납니다. 이 링크를 그대로 다시 여세요.',
          }),
          tb,
          h('p', {
            className: 'src',
            textContent: `숫자는 그 주에 AI가 답의 근거로 적은 횟수, 빗금은 자료에 없던 주입니다. 출처: GenRank.com, ${day(t.weeks.at(-1))} 측정`,
          }),
        );
        if (later) pg.after(box);
      })
      .catch((e) => box.replaceChildren(h('h2', { textContent: '이 지면은 지금' }), h('p', { textContent: e.message })));
  } catch {
    view.replaceChildren(
      h('h1', { className: 'small', textContent: '지면을 열지 못했습니다' }),
      h(
        'p',
        {},
        '링크가 잘렸을 수 있습니다. 보낸 분께 다시 받거나 ',
        h('a', { href: `${base}/`, textContent: '직접 만들어 보세요' }),
        '.',
      ),
    );
  }
}
