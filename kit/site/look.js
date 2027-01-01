// The light and dark switch. theme.js has set the choice before the page was drawn.
const theme = document.getElementById('theme');
if (theme) {
  const root = document.documentElement;
  const say = () => theme.setAttribute('aria-pressed', String(root.dataset.theme === 'light'));
  theme.hidden = false;
  theme.addEventListener('click', () => {
    if (root.dataset.theme === 'light') delete root.dataset.theme; else root.dataset.theme = 'light';
    try { localStorage.setItem('theme', root.dataset.theme ?? 'dark'); } catch { /* storage is off: it holds for this page */ }
    say();
  });
  say();
}

// Search, filters, order and the globe. Without JavaScript the page shows the whole list, rising this week.
const q = document.getElementById('q');
if (q) {
  const list = document.getElementById('rows');
  const count = document.getElementById('count');
  const bar = document.getElementById('bar');
  const rows = [...list.children];
  const lang = document.getElementById('lang');
  const stars = document.getElementById('stars');
  const picks = [...bar.querySelectorAll('select[data-own]')];
  const WORDS = { day: 'today', week: 'this week', month: 'this month', year: 'this year' };
  // The orders and toggles of this list are the ones its page offers. The page opens on the first order.
  const ORDERS = [...bar.querySelectorAll('[data-order]')].map((b) => b.dataset.order);
  const FLAGS = [...bar.querySelectorAll('[data-flag]')].map((b) => b.dataset.flag);
  const own = ORDERS.filter((o) => !['rising', 'stars', 'name'].includes(o));
  const START = { period: 'week', order: ORDERS[0], group: '', ...Object.fromEntries(FLAGS.map((f) => [f, false])) };
  const state = { ...START };
  const number = (r, key) => Number(r.dataset[key]) || 0;
  const byName = (a, b) => a.dataset.name.localeCompare(b.dataset.name, 'en');
  const BY = {
    rising: (a, b) => number(b, state.period) - number(a, state.period) || byName(a, b),
    stars: (a, b) => number(b, 'stars') - number(a, 'stars') || byName(a, b),
    name: byName,
    ...Object.fromEntries(own.map((key) => [key, (a, b) => number(b, key) - number(a, key) || byName(a, b)])),
  };
  const press = (key, value) => { for (const b of bar.querySelectorAll(`[data-${key}]`)) b.setAttribute('aria-pressed', String(b.dataset[key] === value)); };
  // The last rows open their box upwards. Which rows are last changes with every search, filter and order.
  const ends = () => {
    const seen = [...list.children].filter((r) => !r.hidden);
    for (const r of rows) r.classList.toggle('up', seen.indexOf(r) >= Math.max(3, seen.length - 3));
  };
  // The place of a row and its number follow the period, as on ranker.flisk.si.
  const rank = () => {
    [...rows].sort(own.includes(state.order) ? BY[state.order] : BY.rising).forEach((r, i) => {
      const gain = number(r, state.period);
      r.querySelector('.n').textContent = gain || own.includes(state.order) ? i + 1 : '';
      const g = r.querySelector('a.g');
      if (!g) return;
      g.hidden = !gain;
      g.querySelector('b').textContent = `+${gain.toLocaleString('en-US')}`;
      g.querySelector('small').textContent = `stars ${WORDS[state.period]}`;
    });
    for (const t of document.querySelectorAll('[data-total]')) t.hidden = t.dataset.total !== state.period;
    list.classList.toggle('byname', state.order !== 'rising' && !own.includes(state.order));
    list.append(...[...rows].sort(BY[state.order]));
  };
  // The address keeps what was chosen, so that a filtered list can be shared.
  const keep = () => {
    const p = new URLSearchParams(location.search);
    const now = { ...Object.fromEntries(picks.map((s) => [s.id, s.value])), q: q.value.trim(), cat: state.group, period: state.period !== START.period && state.period, order: state.order !== START.order && state.order, lang: lang?.value, stars: Number(stars?.value) ? stars.value : '', ...Object.fromEntries(FLAGS.map((f) => [f, state[f] && '1'])) };
    for (const [key, value] of Object.entries(now)) if (value) p.set(key, value); else p.delete(key);
    history.replaceState(null, '', `${location.pathname}${p.size ? `?${p}` : ''}${location.hash}`);
  };
  const show = () => {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    const least = Number(stars?.value) || 0;
    let n = 0;
    for (const r of rows) {
      r.hidden = !(picks.every((s) => !s.value || (r.dataset[s.id] ?? '').split('|').includes(s.value)) && words.every((w) => r.dataset.search.includes(w)) && (!state.group || r.dataset.group === state.group)
        && (!lang?.value || r.dataset.lang === lang.value) && number(r, 'stars') >= least
        && FLAGS.every((f) => !state[f] || (f === 'rising' ? number(r, state.period) > 0 : r.dataset[f] === '1')));
      if (!r.hidden) n += 1;
    }
    ends();
    const narrowed = picks.some((s) => s.value) || words.length || state.group || lang?.value || least || FLAGS.some((f) => state[f]);
    const about = state.group ? bar.querySelector('[data-show][aria-pressed=true]')?.dataset.about ?? '' : '';
    const said = !narrowed ? '' : n ? `Showing ${n} of ${rows.length}.` : 'Nothing matches that. Try fewer words or filters.';
    count.textContent = [about, said].filter(Boolean).join(' ');
    keep();
  };
  const apply = () => {
    for (const key of ['period', 'order']) press(key, state[key]);
    press('show', state.group);
    for (const b of bar.querySelectorAll('[data-flag]')) b.setAttribute('aria-pressed', String(state[b.dataset.flag]));
    rank();
    show();
  };
  bar.hidden = false;
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const { period, order, flag } = b.dataset;
    if (b.id === 'reset') {
      Object.assign(state, START);
      q.value = '';
      if (lang) lang.value = '';
      if (stars) stars.value = '0';
      for (const s of picks) s.value = '';
    } else if (period) state.period = period;
    else if (order) state.order = order;
    else if (flag) state[flag] = !state[flag];
    else state.group = b.dataset.show;
    apply();
  });
  bar.addEventListener('change', show);
  q.form.addEventListener('submit', (e) => e.preventDefault());
  q.addEventListener('input', show);
  // What the address asks for, such as /?q=voice&period=month. A value that the page does not offer is left out.
  const asked = new URLSearchParams(location.search);
  const offered = (key, value) => [...bar.querySelectorAll(`[data-${key}]`)].some((b) => b.dataset[key] === value);
  q.value = asked.get('q') ?? '';
  if (offered('period', asked.get('period'))) state.period = asked.get('period');
  if (offered('order', asked.get('order'))) state.order = asked.get('order');
  if (offered('show', asked.get('cat'))) state.group = asked.get('cat');
  for (const flag of FLAGS) state[flag] = asked.get(flag) === '1';
  for (const [select, key] of [[lang, 'lang'], [stars, 'stars'], ...picks.map((s) => [s, s.id])]) if (select && [...select.options].some((o) => o.value === asked.get(key))) select.value = asked.get(key);
  apply();
}

// The globe of Ranker. It stands still for people who ask for less motion, and stops while it is out of sight.
const globe = document.getElementById('globe');
if (globe && globe.clientWidth) {
  const x = globe.getContext('2d');
  const d = window.devicePixelRatio || 1;
  const size = globe.clientWidth * d;
  globe.width = size;
  globe.height = size;
  const r = size * .42;
  const mid = size / 2;
  const points = Array.from({ length: 700 }, (_, i) => {
    const a = Math.acos(1 - 2 * (i + .5) / 700);
    const b = Math.PI * (1 + 5 ** .5) * i;
    return [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
  });
  const pins = [[.3, .2], [1.6, .5], [2.9, -.3], [4.2, .6], [5.3, -.1]].map(([lo, la]) => [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo), lo]);
  const draw = (t) => {
    const cos = Math.cos(t / 6000);
    const sin = Math.sin(t / 6000);
    const light = document.documentElement.dataset.theme === 'light';
    x.clearRect(0, 0, size, size);
    for (const [a, b, c] of points) {
      x.fillStyle = `rgba(${light ? '40,90,200' : '125,167,255'},${.15 + .55 * (a * sin + c * cos + 1) / 2})`;
      x.fillRect(mid + (a * cos - c * sin) * r, mid - b * r, d * 1.4, d * 1.4);
    }
    for (const [a, b, c, lo] of pins) {
      if (a * sin + c * cos <= 0) continue;
      const k = (Math.sin(t / 400 + lo) + 1) / 2;
      const at = [mid + (a * cos - c * sin) * r, mid - b * r];
      x.strokeStyle = `rgba(91,228,155,${.9 - .6 * k})`;
      x.beginPath(); x.arc(...at, d * (3 + 8 * k), 0, 6.3); x.stroke();
      x.fillStyle = '#5be49b';
      x.beginPath(); x.arc(...at, d * 3, 0, 6.3); x.fill();
    }
  };
  draw(0);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let frame = 0;
    const loop = (t) => { draw(t); frame = requestAnimationFrame(loop); };
    new IntersectionObserver(([e]) => { cancelAnimationFrame(frame); if (e.isIntersecting) frame = requestAnimationFrame(loop); }).observe(globe);
  }
}
