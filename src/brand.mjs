// 브랜드마다 따로 열리는 주소 /b/{이름}/ 을 만듭니다. 예: /b/어센틱-바버샵/
// 그 브랜드의 분야에서 AI가 읽은 글로 신문을 짜고, 광고 자리에 앉힐 브랜드와 문의할 매체를 함께 보여 줍니다.
import { paper, esc } from '../public/app/paper.js';
import { hasBuyers } from './model.mjs';

// AI 답에 이름은 나오지만(10위 안) 3위 안에는 못 든 브랜드를 고릅니다. 한 브랜드가 여러 분야에 있으면 순위가 높은 분야를 씁니다.
export function brandsOf(cats, named) {
  const brands = new Map();
  for (const cat of cats) {
    if (!hasBuyers(cat.key)) continue;
    const ps = [],
      used = new Set();
    for (const p of cat.pages)
      if (p.k !== 'site' && named(p) && !used.has(p.s)) {
        used.add(p.s);
        ps.push(p);
      }
    if (ps.length < 2) continue;
    for (const b of cat.buyers) {
      const fits = b.r > 3 && b.r <= 10 && b.slug && b.slug.length < 60 && !/[/\\?#%]/.test(b.slug);
      if (fits && !(brands.get(b.slug)?.r <= b.r)) brands.set(b.slug, { ...b, cat, ps });
    }
  }
  return brands;
}

const iga = (t) => {
  const c = t.charCodeAt(t.length - 1) - 44032;
  return c >= 0 && c < 11172 ? t + (c % 28 ? '이' : '가') : `${t} 광고가`;
};

export async function brandPages(brands, { D, page, row, slim, src, genrank }) {
  for (const b of brands.values()) {
    const name = b.cat.name,
      o = {
        s: name,
        k: D.week,
        p: b.ps.slice(0, 4).map((p) => slim(p, D)),
        mix: true,
        y: 'banner',
        b: '',
        l: '',
        hint: b.name.slice(0, 16),
        buyers: [{ name: b.name, slug: b.slug, c: name }],
      };
    await page(`/b/${b.slug}/`, {
      title: `${b.name} 광고를 낼 만한 지면 - ${name}`,
      desc: `AI가 ${name} 질문에 답하며 인용한 매체 ${b.ps.length}곳의 글로 짠 지면입니다. ${b.name} 광고를 앉혀 보고 문의할 매체를 고르세요.`,
      js: 'offer.js',
      body: `<main>
<h1 class="small">${esc(iga(b.name))} 들어갈 지면</h1>
<p class="sum">AI가 「${esc(name)}」 질문에 답할 때 근거로 적은 글입니다. <a href="${genrank}/e/${encodeURIComponent(b.slug)}">GenRank.com ${esc(b.name)}</a> 순위는 이 분야 ${b.r}위입니다. 광고를 앉혀 보고, 아래에서 문의할 매체를 고르세요.</p>
<div class="press"><div id="front">${paper(o, true)}</div><script type="application/json" id="front-data">${JSON.stringify(o).replace(/</g, '\\u003c')}</script></div>
<h2 class="pick">문의할 매체</h2>
<ul class="slots">${b.ps
        .slice(0, 12)
        .map((p) => row(p, false))
        .join('')}</ul>
${src(b.cat.key, name)}
<p class="src">자료로 짠 시안입니다. ${esc(b.name)}에서 의뢰하거나 실은 광고가 아닙니다.</p>
</main>`,
    });
  }
}
