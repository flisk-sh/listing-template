import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { md, render } from './build.mjs';
import { KIND } from '../kind.mjs';
import { ADD_URL, FOLDER, problemsOf, readEntries } from './list.mjs';
import { loadCatalog, readCatalog, withNumbers } from './ranker.mjs';
import { llms, page, ranked, shell } from './site.mjs';
import { similar } from './similar.mjs';
import { fingerprint, stampOf } from './stamp.mjs';
import { LISTS } from './lists.mjs';

const good = { name: 'Good', text: 'It does one thing.', site: 'https://example.com', repo: 'me/good', group: KIND.groups.at(-1).title, ...KIND.example };
const NOW = Date.parse('2026-12-29T12:00:00Z');
const catalog = (items, updated = '2026-12-29T10:00:00Z') => readCatalog({ version: 1, updated, items }, NOW);

test('every file in the list is right', () => {
  assert.equal(readEntries().length, readdirSync(new URL(`../${FOLDER}`, import.meta.url)).length);
});

test('the example behind "Add yours" passes our own check', () => {
  const u = new URL(ADD_URL);
  assert.deepEqual(problemsOf(`my-${KIND.one}`, JSON.parse(u.searchParams.get('value'))), []);
  assert.equal(u.searchParams.get('filename'), `${FOLDER}my-${KIND.one}.json`);
});

test('a wrong file is refused', () => {
  assert.deepEqual(problemsOf('good', good), []);
  const wrong = [
    { name: '' }, { name: 'a\nb' }, { text: 'No full stop' }, { text: `${'x'.repeat(140)}.` }, { site: 'http://example.com' }, { site: 'javascript:alert(1)' },
    { site: 'https://example.com/?q=1' }, { site: 'https://example.com/"onclick' }, { repo: 'https://github.com/me/good' }, { repo: '../x' }, { repo: 1 }, { group: 'Mine' }, { icon: 'flisk' }, { extra: 1 },
  ];
  for (const w of wrong) assert.notDeepEqual(problemsOf('good', { ...good, ...w }), [], JSON.stringify(w));
  for (const id of ['../x', 'A', 'a b', '-a']) assert.notDeepEqual(problemsOf(id, good), [], id);
  for (const e of [null, [], 'x']) assert.equal(problemsOf('good', e).length, 1);
});

test('a list with logos refuses an entry without a real picture', () => {
  const docs = pathToFileURL(`${mkdtempSync(join(tmpdir(), 'kit-'))}/`);
  for (const d of ['entries/', 'logos/']) mkdirSync(new URL(d, docs));
  writeFileSync(new URL('entries/good.json', docs), JSON.stringify(good));
  const read = () => readEntries(new URL('entries/', docs), { logos: true });
  assert.throws(read, /needs a logo/);
  writeFileSync(new URL('logos/good.png', docs), '<svg onload="alert(1)"></svg>');
  assert.throws(read, /needs a logo/);
  writeFileSync(new URL('logos/good.png', docs), Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'));
  assert.equal(read()[0].logo, 'good.png');
  assert.match(render(read()), /<img src="docs\/logos\/good\.png"/);
  assert.match(page(read()), /<img src="\/logos\/good\.png"/);
});

test('numbers come from Ranker, and what it blocks is left out', () => {
  const by = catalog([
    { repo: 'Me/Good', state: 'listed', stars: 10, gain_week: 3, page: 'https://ranker.flisk.si/p/me-good' },
    { repo: 'me/bad', state: 'blocked', stars: 10, gain_week: 3, page: 'https://ranker.flisk.si/p/me-bad' },
  ]);
  const shown = withNumbers([{ ...good, id: 'good' }, { ...good, id: 'bad', repo: 'me/bad' }, { ...good, id: 'new', repo: 'me/new' }], by);
  assert.deepEqual(shown.map((e) => [e.id, e.week]), [['good', 3], ['new', undefined]]);
});

test('an old catalog still blocks, but gives no numbers', () => {
  const by = catalog([{ repo: 'me/good', state: 'listed', stars: 10, gain_week: 3 }, { repo: 'me/bad', state: 'blocked' }], '2026-12-20T10:00:00Z');
  assert.equal(by.get('me/good').week, 0);
  assert.equal(by.get('me/bad').blocked, true);
  assert.throws(() => readCatalog({ version: 2 }));
});

test('words from a file cannot become markup', () => {
  const evil = { ...good, id: 'evil', name: '<b>[x](y)', text: '"><img src=x> `a` | b.' };
  assert.doesNotMatch(md(evil.name + evil.text), /[<[\]`|]/);
  assert.doesNotMatch(render([evil]), /<img src=x>/);
  assert.doesNotMatch(page([evil]), /<img src=x>|<b>\[/);
});

test('the README, the website and llms.txt hold every entry', () => {
  const entries = readEntries();
  const all = [render(entries), page(entries), llms(entries)];
  for (const e of entries) for (const text of all) assert.ok(text.includes(e.site), e.id);
  for (const text of all) assert.doesNotMatch(text, /undefined|\[object/);
});

test('the site has the address of the catalog in its Cloudflare settings', () => {
  assert.ok(readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8').includes(`pattern = "${KIND.site.replace('https://', '')}"`));
});

test('the numbers are read from the Ranker repository on GitHub, and a failed read is an error', async () => {
  const asked = [];
  const answer = (ok, status) => async (url) => { asked.push(url); return { ok, status, json: async () => ({ version: 1, updated: new Date().toISOString(), items: [{ repo: 'Me/Good', page: 'https://ranker.flisk.si/p/me-good', stars: 5 }] }) }; };
  assert.equal((await loadCatalog(answer(true, 200))).get('me/good').stars, 5);
  // Not ranker.flisk.si: it answers 403 to a GitHub runner.
  assert.deepEqual(asked, ['https://raw.githubusercontent.com/flisk-sh/awesome-github-repos/catalog/catalog.json']);
  await assert.rejects(loadCatalog(answer(false, 404)), /answered 404/);
});

test('the list starts with what rises, and only that has a place', () => plain(() => {
  const e = (id, week) => ({ ...good, id, name: id, week, slug: id });
  assert.deepEqual(ranked([e('b'), e('c', 5), e('a'), e('d', 9)]).map((x) => x.id), ['d', 'c', 'a', 'b']);
  const html = page([e('b'), e('c', 5)]);
  assert.match(html, /id="c"[^>]*>\n<span class="n">1</);
  assert.match(html, /id="b"[^>]*>\n<span class="n"></);
}));

test('an entry can have a button, such as Play', () => {
  const before = KIND.button;
  try {
    KIND.button = (e) => (e.id === 'game' ? 'Play' : '');
    const html = page([{ ...good, id: 'game', name: 'Chess' }, { ...good, id: 'tool' }]);
    assert.match(html, /<a class="pill go" href="https:\/\/example\.com" data-flisk-event="open_entry">Play<span class="hidden"> Chess</);
    assert.equal(html.split('class="pill go"').length, 2);
  } finally {
    if (before) KIND.button = before; else delete KIND.button;
  }
});

test('the search box has the cursor when the page opens, and nothing else does', () => {
  const html = page([]);
  assert.equal(html.match(/<[^>]*\sautofocus[\s>]/g)?.length, 1);
  assert.match(html, /<input id="q" type="search" autofocus /);
});

test('a row shows up to three others, the most alike first, then its own group', () => {
  const e = (id, text, group = KIND.groups[0].title, stars = 0) => ({ ...good, id, name: id, text, group, stars });
  const entries = [e('a', 'Edits video clips.'), e('b', 'Cuts video clips.', KIND.groups.at(-1).title), e('c', 'Sends mail.', KIND.groups[0].title, 5), e('d', 'Reads logs.'), e('f', 'Draws maps.'), e('g', 'Other thing.', KIND.groups.at(-1).title)];
  assert.deepEqual(similar(entries)(entries[0]).map((x) => x.id), ['b', 'c', 'd']);
  assert.deepEqual(similar([entries[0]])(entries[0]), []);
});

test('a README button for every entry with a repository, and only for those', () => {
  const html = page([{ ...good, id: 'good' }, { ...good, id: 'none', repo: undefined, site: 'https://none.example.com' }]);
  assert.equal(html.match(/class="pill readme"/g).length, 1);
});

test('nobody changed the kit here: it comes from flisk-sh/listing-template', () => {
  const kit = new URL('./', import.meta.url);
  assert.equal(fingerprint(kit), stampOf(kit), 'Change kit/ in flisk-sh/listing-template, and run there: node kit/stamp.mjs');
});

test('every list in the menu has its own id, an https address and a repository', () => {
  assert.equal(new Set(LISTS.map((l) => l.id)).size, LISTS.length);
  assert.ok(LISTS.some((l) => l.id === 'websites'));
  for (const l of LISTS) {
    assert.match(l.site, /^https:\/\/[a-z.]+\.flisk\.si$/);
    assert.match(l.repo, /^https:\/\/github\.com\/flisk-sh\/[\w-]+$/);
    assert.ok(l.name && l.title && l.what, l.id);
  }
});

test('a list with a kind in Ranker shows what is trending today, and another does not', () => {
  assert.equal(page([{ id: 'good', ...good }]).includes(`<script src="/rising.js" data-kind="${KIND.rising}" defer>`), Boolean(KIND.rising));
  const script = readFileSync(new URL('site/rising.js', import.meta.url), 'utf8');
  assert.ok(!script.includes('innerHTML'), "other people's words go in as text");
});

test('the front page names Flisk, has a picture to share, and names the link a visitor came for', () => {
  const html = page([{ ...good, id: 'good' }]);
  assert.match(html, /<title>[^<]*Flisk/);
  assert.match(html, /<meta property="og:image" content="https:\/\/flisk\.si\/og\.png">/);
  assert.match(html, /<h3><a href="[^"]*" data-flisk-event="open_entry">/);
});

test('the list sorts and filters like Ranker', () => {
  const entries = withNumbers([{ ...good, id: 'a', repo: 'me/a' }, { ...good, id: 'b', repo: 'me/b', site: 'https://b.example.com' }], catalog([
    { repo: 'me/a', stars: 2000, gain_day: 5, gain_week: null, gain_month: 40, gain_year: 90, language: 'Go', verified: true, page: 'https://ranker.flisk.si/p/me-a' },
    { repo: 'me/b', stars: 10, gain_week: 3, language: '"><img>', page: 'https://ranker.flisk.si/p/me-b' },
  ]));
  assert.deepEqual([entries[0].day, entries[0].month, entries[0].year, entries[0].verified, entries[1].language], [5, 40, 90, true, '']);
  const html = page(entries);
  for (const control of ['data-period="day"', 'data-period="year"', 'data-order="stars"', 'data-flag="verified"', 'data-flag="rising"', 'id="stars"', 'id="reset"']) assert.ok(html.includes(control), control);
  assert.match(html, /id="a" [^>]*data-lang="Go" data-stars="2000" data-verified="1" data-day="5" data-week="0" data-month="40" data-year="90"/);
  assert.match(html, /<a class="g" href="https:\/\/ranker\.flisk\.si\/p\/me-a" hidden>/); // nothing this week, something today
  assert.match(html, /data-total="week"><b>\+3</);
  // one language, so no language filter
  assert.ok(!html.includes('id="lang"'));
});

test('a list can have its own orders, toggles and a figure on each row', () => {
  const before = { orders: KIND.orders, toggles: KIND.toggles, figure: KIND.figure };
  Object.assign(KIND, {
    orders: [{ id: 'value', label: 'Value', value: (e) => (e.id === 'b' ? 100 : 1) }],
    toggles: [{ id: 'easy', label: 'No investor needed', title: 'Apply yourself', test: (e) => e.id === 'b' }],
    figure: (e) => (e.id === 'b' ? ['$100', 'up to'] : null),
  });
  try {
    const html = page([{ ...good, id: 'a' }, { ...good, id: 'b' }]);
    assert.ok(html.indexOf('id="b"') < html.indexOf('id="a"'));
    assert.match(html, /data-order="value" aria-pressed="true"/);
    assert.match(html, /data-flag="easy"/);
    assert.match(html, /data-easy="1" data-value="100"/);
    assert.match(html, /<span class="g"><b>\$100<\/b><small>up to<\/small><\/span>/);
    assert.ok(!html.includes('data-order="rising"'));
  } finally {
    for (const [key, value] of Object.entries(before)) if (value) KIND[key] = value; else delete KIND[key];
  }
});

// For the tests of a list without its own orders, whatever this list has.
const plain = (fn) => {
  const { orders, toggles } = KIND;
  delete KIND.orders;
  delete KIND.toggles;
  try { fn(); } finally {
    if (orders) KIND.orders = orders;
    if (toggles) KIND.toggles = toggles;
  }
};

test('a list can have its own filters', () => {
  const before = KIND.selects;
  KIND.selects = [{ id: 'company', label: 'Company', of: (e) => (e.id === 'a' ? ['Acme', 'Bolt'] : ['Core']) }];
  try {
    const html = page([{ ...good, id: 'a' }, { ...good, id: 'b' }]);
    assert.match(html, /<select data-own id="company" class="pill" aria-label="Company"><option value="">Company: any<\/option><option value="Acme">/);
    assert.match(html, /data-company="Acme\|Bolt"/);
  } finally {
    if (before) KIND.selects = before; else delete KIND.selects;
  }
});

test('without numbers there is no control that would change nothing', () => plain(() => {
  const html = page([good].map((e) => ({ ...e, id: 'good' })));
  for (const control of ['data-period', 'data-order="stars"', 'data-flag', 'id="stars"', 'id="lang"']) assert.ok(!html.includes(control), control);
  assert.ok(html.includes('data-order="name"'));
}));

test('"Add yours" leads where the list says, and a list without a box above it shows none', () => {
  const html = page([{ ...good, id: 'good', week: 0 }]);
  assert.ok(html.includes(`href="${ADD_URL.replaceAll('&', '&amp;')}"`));
  assert.equal(KIND.start, undefined);
  assert.ok(!html.includes('class="box start"'));
});

test('a list can make its own page with the look of the kit', () => {
  assert.match(shell({ title: 'Page', about: 'x', body: '<p>hi</p>' }), /<main id="main" tabindex="-1">\n<p>hi<\/p>/);
});
