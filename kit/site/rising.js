// "Trending today": what gained the most stars on GitHub today in this list's kind, from Flisk Ranker. The words are
// other people's, so they go in as text, never as markup. With no answer the page stays as it was.
'use strict';
(() => {
  const kind = document.currentScript?.dataset.kind;
  const after = document.querySelector('main header.hero, main header.top, main section.hero');
  if (!kind || !after || location.pathname !== '/') return;
  const CSS = `#trending-now{box-sizing:border-box;width:100%;max-width:75rem;margin:0 auto;padding:24px 0 8px}
#trending-now h2{margin:0 0 12px;font-size:1.15rem}
#trending-now ul{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;margin:0;padding:0;list-style:none}
#trending-now a{display:flex;flex-direction:column;gap:8px;height:100%;box-sizing:border-box;padding:14px;border:1px solid color-mix(in srgb,currentColor 18%,transparent);border-radius:14px;color:inherit;text-decoration:none;min-width:0}
#trending-now a:hover{border-color:color-mix(in srgb,currentColor 45%,transparent)}
#trending-now .who{display:flex;align-items:center;gap:8px;font-weight:600;overflow-wrap:anywhere}
#trending-now img{flex:none;width:28px;height:28px;border-radius:8px}
#trending-now .what{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:.85rem;opacity:.75}
#trending-now .gain{margin-top:auto;font-size:.8rem;color:#2ea866}
#trending-now p{margin:10px 0 0;font-size:.8rem;opacity:.65}
#trending-now p a{display:inline;padding:0;border:0;text-decoration:underline}
@media (max-width:84rem){#trending-now{padding-left:16px;padding-right:16px}}`;
  const element = (tag, props = {}, ...children) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...children);
    return e;
  };
  const card = (r) => {
    const [owner] = r.repo.split('/');
    const face = element('img', { src: `https://avatars.githubusercontent.com/${encodeURIComponent(owner)}?s=56`, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer' });
    face.onerror = () => face.remove();
    const link = element('a', { href: `https://github.com/${r.repo}`, rel: 'noopener nofollow', target: '_blank' },
      element('span', { className: 'who' }, face, r.repo.split('/')[1]),
      element('span', { className: 'what', textContent: r.tagline || r.repo }),
      element('span', { className: 'gain', textContent: `+${Number(r.gain).toLocaleString('en-US')} stars today` }));
    link.dataset.fliskEvent = 'open_trending';
    return element('li', {}, link);
  };
  const fill = async () => {
    const res = await fetch(`https://ranker.flisk.si/api/trending?period=daily&kind=${encodeURIComponent(kind)}`, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return;
    const rows = (await res.json()).filter((r) => /^[\w.-]+\/[\w.-]+$/.test(r.repo) && r.gain > 0 && !/deep-?fake|face.?swap|hacking|nsfw|porn/i.test(`${r.repo} ${r.tagline}`)).slice(0, 8);
    if (!rows.length) return;
    const from = element('p', {}, 'Stars counted by ', element('a', { href: 'https://ranker.flisk.si', textContent: 'Flisk Ranker' }), '. New every day. Not all of these are on this list.');
    after.after(element('section', { id: 'trending-now' }, element('style', { textContent: CSS }), element('h2', { textContent: 'Trending today' }), element('ul', {}, ...rows.map(card)), from));
  };
  fill().catch(() => {});
})();
