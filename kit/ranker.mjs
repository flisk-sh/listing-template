// The numbers and the safety gate, both from Flisk Ranker's catalog (docs/adr/0003). Ranker writes it every hour, on the branch
// `catalog` of flisk-sh/awesome-github-repos. ranker.flisk.si/catalog.json leads to the same file, but answers 403 to a GitHub runner.
export const CATALOG = 'https://raw.githubusercontent.com/flisk-sh/awesome-github-repos/catalog/catalog.json';
const PAGE = /^https:\/\/ranker\.flisk\.si\/p\/([a-z0-9._-]+)$/i;
const DAY = 86_400_000;

/** Repository in lower case -> { slug, stars, day, week, month, year, language, verified, blocked }. No numbers from a catalog older than three days. */
export function readCatalog(c, now = Date.now()) {
  if (c?.version !== 1 || !Array.isArray(c.items)) throw new Error("Ranker's catalog has a form that this code does not know");
  const fresh = now - Date.parse(c.updated) < 3 * DAY;
  const by = new Map();
  for (const i of c.items) {
    if (typeof i?.repo !== 'string') continue;
    const whole = (n) => (fresh && Number.isSafeInteger(n) && n > 0 ? n : 0);
    const language = typeof i.language === 'string' && /^[\w #+.'-]{1,30}$/.test(i.language) ? i.language : '';
    by.set(i.repo.toLowerCase(), { slug: PAGE.exec(i.page ?? '')?.[1], stars: whole(i.stars), day: whole(i.gain_day), week: whole(i.gain_week), month: whole(i.gain_month), year: whole(i.gain_year), language, verified: i.verified === true, blocked: i.state === 'blocked' });
  }
  return by;
}

export async function loadCatalog(get = fetch) {
  const res = await get(CATALOG, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Ranker's catalog answered ${res.status}`);
  return readCatalog(await res.json());
}

/** The entries to show, each with its numbers. What Ranker blocks is left out, and we do not say so: the logs are public. */
export const withNumbers = (entries, catalog) => entries.flatMap((e) => {
  const n = e.repo && catalog.get(e.repo.toLowerCase());
  if (!n) return [e];
  const { blocked, ...numbers } = n;
  return blocked ? [] : [{ ...e, ...numbers }];
});
