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

// Search, filters, order and the globe. Without JavaScript the page shows the whole list.
const q = document.getElementById('q');
if (q) {
  const list = document.getElementById('rows');
  const count = document.getElementById('count');
  const rising = [...list.children];
  const byName = [...rising].sort((a, b) => a.dataset.name.localeCompare(b.dataset.name, 'en'));
  const press = (key, on) => { for (const b of document.querySelectorAll(`[data-${key}]`)) b.setAttribute('aria-pressed', String(b === on)); };
  let group = '';
  let about = '';
  // The last rows open their box upwards. Which rows are last changes with every search, filter and order.
  const ends = () => {
    const seen = [...list.children].filter((r) => !r.hidden);
    for (const r of rising) r.classList.toggle('up', seen.indexOf(r) >= Math.max(3, seen.length - 3));
  };
  const show = () => {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    for (const r of rising) {
      r.hidden = !(words.every((w) => r.dataset.search.includes(w)) && (!group || r.dataset.group === group));
      if (!r.hidden) n += 1;
    }
    ends();
    count.textContent = [about, words.length ? (n ? `${n} found.` : 'Nothing matches that. Try fewer words.') : ''].filter(Boolean).join(' ');
  };
  document.getElementById('bar').hidden = false;
  document.getElementById('bar').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.order) {
      press('order', b);
      list.classList.toggle('byname', b.dataset.order === 'name');
      list.append(...(b.dataset.order === 'name' ? byName : rising));
      ends();
    } else {
      press('show', b);
      group = b.dataset.show;
      about = b.dataset.about ?? '';
      show();
    }
  });
  q.form.addEventListener('submit', (e) => e.preventDefault());
  q.addEventListener('input', show);
  // A search in the address: /?q=voice
  q.value = new URLSearchParams(location.search).get('q') ?? '';
  show();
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
