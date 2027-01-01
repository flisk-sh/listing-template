// Makes the website in dist/ from the list: bun kit/site.mjs. Static files only, so a visit costs no Worker request.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { KIND } from '../kind.mjs';
import { ADD_URL, groupsOf, readEntries } from './list.mjs';
import { LISTS, otherLists } from './lists.mjs';
import { loadCatalog, withNumbers } from './ranker.mjs';
import { similar } from './similar.mjs';

const ICONS = 'https://raw.githubusercontent.com/flisk-sh/flisk-emoji/main/apps/small/';
const HOST = KIND.site.replace('https://', '');
const REPO = `https://github.com/${KIND.repo}`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Where "Add yours" leads. A list that keeps its entries somewhere else names its own page in KIND.add.
const ADD = KIND.add ?? ADD_URL;
const aboutOf = (n) => `${KIND.headline} ${KIND.lede} ${n} to choose from${KIND.summary ?? ', with the GitHub stars each one gained this week.'}`;

const TONES = ['#1D4ED8', '#7C3AED', '#B45309', '#0F766E', '#BE185D', '#334155'];
const toneOf = (id) => TONES[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % TONES.length];
const short = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, '')}k` : String(n));
const isSentence = (f) => /[.?!]$/.test(f);
const pill = (words, more = '') => `<span class="pill${more}">${words}</span>`;

/** Most stars this week first, then A to Z. Only an entry that gained stars has a place. */
export const ranked = (entries) => [...entries].sort((a, b) => (b.week || 0) - (a.week || 0) || a.name.localeCompare(b.name, 'en'));
// A list can have its own orders, such as by value: KIND.orders = [{ id, label, value: (e) => number }]. The first one is how the page opens.
const orders = () => KIND.orders ?? [];
const opened = (entries) => {
  const [first] = orders();
  return first ? ranked(entries).sort((a, b) => num(first.value(b)) - num(first.value(a)) || a.name.localeCompare(b.name, 'en')) : ranked(entries);
};

// The periods of ranker.flisk.si. The page opens on this week.
const PERIODS = [['day', 'Today', 'today'], ['week', 'This week', 'this week'], ['month', 'This month', 'this month'], ['year', 'This year', 'this year']];
const STARS = [['0', 'Stars: any'], ['1000', 'Stars: 1k+'], ['10000', 'Stars: 10k+'], ['50000', 'Stars: 50k+']];
const num = (n) => Math.max(0, Number(n) || 0);
const toggle = (key, words, title) => `<button type="button" class="pill tg" data-flag="${key}" title="${title}" aria-pressed="false">${words}</button>`;
const press = (key, value, words, on, more = '') => `<button type="button" class="pill" data-${key}="${value}"${more} aria-pressed="${on}">${words}</button>`;

/** The filters and the order, as on ranker.flisk.si. A control that would change nothing is left out. */
function controls(entries, groups) {
  const languages = [...new Set(entries.map((e) => e.language).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'en'));
  const counted = entries.some((e) => e.stars || e.day || e.week || e.month || e.year);
  const select = (id, label, options) => `<select id="${id}" class="pill" aria-label="${label}">${options.map(([v, words]) => `<option value="${esc(v)}">${esc(words)}</option>`).join('')}</select>`;
  // A list's own filters, such as by company: KIND.selects = [{ id, label, of: (e) => [words] }].
  const own = (KIND.selects ?? []).map((s) => {
    const values = [...new Set(entries.flatMap(s.of))].sort((a, b) => a.localeCompare(b, 'en'));
    return values.length > 1 ? `${select(s.id, s.label, [['', `${s.label}: any`], ...values.map((v) => [v, v])])}\n` : '';
  }).join('').replaceAll('<select ', '<select data-own ');
  return `<div class="bar" id="bar" hidden>
${counted ? `<div class="when"><p class="lbl">Rising right now</p><div class="pills" role="group" aria-label="Period">${PERIODS.map(([id, words]) => press('period', id, words, id === 'week')).join('')}</div></div>\n` : ''}<div class="fbar">
${own}${languages.length > 1 ? `${select('lang', 'Language', [['', 'Language: all'], ...languages.map((l) => [l, l])])}\n` : ''}${counted ? `${select('stars', 'Minimum stars', STARS)}\n` : ''}${entries.some((e) => e.verified) ? `${toggle('verified', '&#10003; Verified', 'Only products whose badge is in their README')}\n` : ''}${counted ? `${toggle('rising', '&#8599; Rising', 'Only those that gained stars in this period')}\n` : ''}${(KIND.toggles ?? []).filter((t) => entries.some(t.test)).map((t) => `${toggle(t.id, esc(t.label), esc(t.title))}\n`).join('')}<div class="pills" role="group" aria-label="Order">${orders().map((o, i) => press('order', o.id, esc(o.label), i === 0)).join('')}${counted || !orders().length ? press('order', 'rising', 'Rising', !orders().length) : ''}${counted ? press('order', 'stars', 'Most stars', false) : ''}${press('order', 'name', 'A to Z', false)}</div>
<button type="button" class="pill" id="reset">Reset</button></div>
<div class="pills" role="group" aria-label="Show">${press('show', '', 'All', true)}${groups.map((g) => press('show', esc(g.title), esc(g.title), false, ` data-about="${esc(g.about ?? '')}"`)).join('')}</div></div>
<p id="count" role="status" class="note"></p>`;
}

/** The totals under the list, as on ranker.flisk.si. */
function totals(entries) {
  const sum = (key) => entries.reduce((n, e) => n + num(e[key]), 0);
  const verified = entries.filter((e) => e.verified).length;
  const box = (value, words, more = '') => `<div${more}><b>${value}</b><span class="lbl">${words}</span></div>`;
  return `<div class="stats">${box(entries.length, `${esc(KIND.name)} listed`)}${sum('stars') ? box(short(sum('stars')), 'Stars in total') : ''}${PERIODS.filter(([id]) => sum(id)).map(([id, , words]) => box(`+${short(sum(id))}`, `Stars ${words}`, ` data-total="${id}"${id === 'week' ? '' : ' hidden'}`)).join('')}${verified ? box(verified, 'Verified by makers') : ''}</div>`;
}

// Shown by look.css while the pointer or the keyboard rests on the row.
const beside = (others) => (others.length ? `\n<div class="sim"><p class="lbl">Similar</p>${others.map((o) => `<a href="${esc(o.site)}"><span><b>${esc(o.name)}</b>${o.stars ? `<small>&#9733; ${short(o.stars)}</small>` : ''}</span><span>${esc(o.text)}</span></a>`).join('')}</div>` : '');

const row = (e, i, others) => {
  const facts = KIND.facts(e);
  const ours = KIND.groups.find((g) => g.title === e.group)?.by === 'flisk';
  const gains = PERIODS.map(([id]) => ` data-${id}="${num(e[id])}"`).join('');
  const own = [...(KIND.toggles ?? []).map((t) => ` data-${t.id}="${t.test(e) ? 1 : 0}"`), ...orders().map((o) => ` data-${o.id}="${num(o.value(e))}"`)].join('');
  const picks = (KIND.selects ?? []).map((s) => ` data-${s.id}="${esc(s.of(e).join('|'))}"`).join('');
  const figure = KIND.figure?.(e);
  return `<li class="row" id="${e.id}" data-group="${esc(e.group)}" data-name="${esc(e.name.toLowerCase())}" data-lang="${esc(e.language ?? '')}" data-stars="${num(e.stars)}" data-verified="${e.verified ? 1 : 0}"${gains}${own}${picks} data-search="${esc([e.name, e.text, e.group, ...facts].join(' ').toLowerCase())}">
<span class="n">${e.week || orders().length ? i + 1 : ''}</span>
<span class="mk${e.logo ? ' logo' : ''}" aria-hidden="true"${e.icon || e.logo ? '' : ` style="background:${toneOf(e.id)}"`}>${e.icon || e.logo ? `<img src="${e.icon ? `/icons/${e.icon}.svg` : `/logos/${e.logo}`}" width="28" height="28" alt="" loading="lazy">` : esc([...e.name][0].toUpperCase())}</span>
<div class="m"><h3><a href="${esc(e.site)}" data-flisk-event="open_entry">${esc(e.name)}</a></h3>${ours ? ` ${pill('By Flisk', ' ok')}` : ''}${e.verified ? ` ${pill('&#10003; Verified', ' ok')}` : ''}
<p>${esc(e.text)}</p>${facts.filter(isSentence).map((f) => `\n<p class="fact">${esc(f)}</p>`).join('')}
<div class="tags">${[KIND.button?.(e) && `<a class="pill go" href="${esc(e.site)}" data-flisk-event="open_entry">${esc(KIND.button(e))}<span class="hidden"> ${esc(e.name)}</span></a>`, pill(esc(e.group)), ...facts.filter((f) => !isSentence(f)).map((f) => pill(esc(f), ' keep')), e.stars && pill(`&#9733; ${short(e.stars)}<span class="hidden"> stars</span>`), e.repo && `<a class="pill" href="https://github.com/${e.repo}">Code<span class="hidden"> of ${esc(e.name)}</span></a>`, e.repo && `<button type="button" class="pill readme" data-repo="${esc(e.repo)}" data-name="${esc(e.name)}" hidden>README<span class="hidden"> of ${esc(e.name)}</span></button>`].filter(Boolean).join(' ')}</div></div>
${e.slug && PERIODS.some(([id]) => e[id]) ? `<a class="g" href="https://ranker.flisk.si/p/${e.slug}"${e.week ? '' : ' hidden'}><b>+${num(e.week).toLocaleString('en-US')}</b><small>stars this week</small></a>` : ''}${figure ? `<span class="g"><b>${esc(figure[0])}</b><small>${esc(figure[1])}</small></span>` : ''}${beside(others)}
</li>`;
};

const menu = `<nav aria-label="Lists"><a class="l" href="/">${esc(KIND.name)}</a><div class="nav-links">${LISTS.map((l) => (l.id === KIND.id ? `<a href="/" aria-current="page">${l.name}</a>` : `<a href="${l.site}">${l.name}</a>`)).join('')}<a href="https://ranker.flisk.si">Ranker</a></div><button type="button" class="theme" id="theme" aria-label="Light colours" aria-pressed="false" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button><a class="cta" href="${esc(ADD)}">Add yours</a></nav>`;

export function shell({ title, about, path = '/', index = true, body, facts = '' }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#000">
<title>${esc(/flisk/i.test(title) ? title : `${title} · Flisk`)}</title>
<meta name="description" content="${esc(about)}">${index ? `\n<link rel="canonical" href="${KIND.site}${path}">` : '\n<meta name="robots" content="noindex">'}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(KIND.title)}">
<meta property="og:description" content="${esc(about)}">
<meta property="og:url" content="${KIND.site}${path}">
<meta property="og:image" content="https://flisk.si/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=2">
<script src="/theme.js"></script>
<link rel="stylesheet" href="/look.css" data-flisk-bar-font>${facts}
<script defer data-domain="${HOST}" src="https://analytics.flisk.si/a.js"></script>
<script src="https://flisk.si/assets/bar.js" data-product="${esc(KIND.title)}" data-icon="/icon.svg" data-text="${esc(`${KIND.headline} ${KIND.lede}`)}" defer></script>
<script src="https://flisk.si/assets/footer.js" defer></script>
<script src="/look.js" defer></script>
<script src="/readme.js" defer></script>
${KIND.rising ? `<script src="/rising.js" data-kind="${esc(KIND.rising)}" defer></script>\n` : ''}</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="w">
${menu}
<main id="main" tabindex="-1">
${body}
</main>
</div>
</body>
</html>
`;
}

export function page(entries) {
  const list = opened(entries);
  const groups = groupsOf(entries);
  const like = similar(entries);
  const facts = { '@context': 'https://schema.org', '@type': 'ItemList', name: KIND.title, numberOfItems: list.length, itemListElement: list.map((e, i) => ({ '@type': 'ListItem', position: i + 1, name: e.name, url: `${KIND.site}/#${e.id}` })) };
  return shell({
    title: `${KIND.title}: ${KIND.headline.replace(/\.$/, '')}`, about: aboutOf(entries.length),
    facts: `\n<script type="application/ld+json">${JSON.stringify(facts).replace(/</g, '\\u003c')}</script>`,
    body: `<header class="hero"><div class="t"><p class="lbl">${esc(KIND.title)} &middot; ${entries.length} ${KIND.many ?? KIND.id}</p>
<h1>${esc(KIND.headline)}</h1>
<p class="sub">${esc(KIND.lede)}</p>
<form class="srch" role="search"><label class="hidden" for="q">Search the list</label><input id="q" type="search" autofocus placeholder="Search ${entries.length} ${KIND.many ?? KIND.id}" autocomplete="off"></form></div>
<canvas id="globe" width="220" height="220" aria-hidden="true"></canvas></header>
${KIND.start ?? ''}<div class="cols"><section class="a" aria-label="The list">
${controls(entries, groups)}
<ol class="rows" id="rows">
${list.map((e, i) => row(e, i, like(e))).join('\n')}
</ol></section>
<aside class="b" aria-label="About this list">
<section class="box"><h2 class="lbl">Add yours</h2><p>One small file on GitHub, and nothing to install. After we merge it, it is on this page.</p>
<p class="acts"><a class="btn p" href="${esc(ADD)}">Add your ${KIND.one}</a> <a class="btn" href="${REPO}/blob/main/CONTRIBUTING.md">What we accept</a></p></section>
<section class="box blue"><h2 class="lbl">More lists</h2><ul>${otherLists.map((l) => `<li><a href="${l.site}">${l.name}</a> ${l.what}</li>`).join('')}</ul></section>
<section class="box"><h2 class="lbl">About this list</h2><p>${esc(KIND.about)}</p><p>${esc(KIND.care)}</p>
<p class="note">${KIND.note ?? 'Stars are counted by <a href="https://ranker.flisk.si/">Flisk Ranker</a>, and read once a day here.'} The same list for a program: <a href="/${KIND.id}.json">${KIND.id}.json</a>. The typeface, Flisk Sans, loads from GitHub (raw.githubusercontent.com), which receives your IP address.</p></section>
</aside></div>
${totals(entries)}`,
  });
}

export const llms = (entries) => `# ${KIND.title}

> ${aboutOf(entries.length)}

${KIND.about} The whole list as JSON: ${KIND.site}/${KIND.id}.json

${groupsOf(entries).map((g) => `## ${g.title}\n\n${g.items.map((e) => `- [${e.name}](${e.site}): ${e.text}`).join('\n')}`).join('\n\n')}

## Links

- Source: ${REPO}
- All Flisk products: https://flisk.si
`;

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const here = (p) => new URL(p, import.meta.url);
  const entries = withNumbers(readEntries(), await loadCatalog());
  rmSync(here('../dist'), { recursive: true, force: true });
  mkdirSync(here('../dist/icons'), { recursive: true });
  cpSync(here('site'), here('../dist'), { recursive: true });
  if (existsSync(here('../site'))) cpSync(here('../site'), here('../dist'), { recursive: true }); // files that only this list has
  if (existsSync(here('../docs/logos'))) cpSync(here('../docs/logos'), here('../dist/logos'), { recursive: true });
  const write = (name, body) => writeFileSync(here(`../dist/${name}`), body);
  const icon = async (n) => {
    const res = await fetch(`${ICONS}${n}.svg`, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`the icon ${n}: GitHub answered ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  };
  await Promise.all([...new Set(entries.flatMap((e) => e.icon ?? []))].map(async (n) => write(`icons/${n}.svg`, await icon(n))));
  write('icon.svg', await icon(KIND.icon));
  write('index.html', page(entries));
  write('404.html', shell({ title: `Page not found: ${KIND.title}`, about: 'There is no page at this address.', index: false, body: '<header class="hero"><div class="t"><h1>No page here</h1><p class="sub">The address may be old or mistyped.</p><p class="acts"><a class="btn p" href="/">See the list</a></p></div></header>' }));
  write('llms.txt', llms(entries));
  write(`${KIND.id}.json`, JSON.stringify({ [KIND.id]: entries }, null, 1));
  write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${KIND.site}/sitemap.xml\n`);
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${KIND.site}/</loc></url></urlset>\n`);
  write('_headers', `/*
  Content-Security-Policy: default-src 'none'; script-src 'self' https://flisk.si https://analytics.flisk.si; connect-src https://analytics.flisk.si https://api.github.com${KIND.rising ? ' https://ranker.flisk.si' : ''}; style-src 'self' 'unsafe-inline' https://flisk.si; font-src 'self' https://raw.githubusercontent.com; img-src 'self' https: data:; media-src https:; base-uri 'none'; form-action 'none'; frame-ancestors 'self' https://analytics.flisk.si
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Strict-Transport-Security: max-age=31536000; includeSubDomains

/llms.txt
  Content-Type: text/plain; charset=utf-8

/${KIND.id}.json
  Access-Control-Allow-Origin: *
`);
  console.log(`dist/: ${entries.length} entries`);
}
