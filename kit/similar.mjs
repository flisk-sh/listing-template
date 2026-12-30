// The three entries shown when somebody rests on a row (docs/adr/0002). Alike by the words they share, as Ranker works out
// alternatives (src/rivals.js in flisk-sh/awesome-github-repos). A list is small, so the places that stay free go to the
// same group, the most starred first.
const STOP = new Set('a an and are as at be by can for from get how in into is it its of on or that the this to use using with without you your my our we any all no not one more most best free open source tool app project simple fast easy new build built based just like via up out do does claude'.split(' '));
const MIN_SCORE = 0.2, MIN_WORDS = 2;

const words = (s) => (String(s).toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
  .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('os') ? w.slice(0, -1) : w))
  .filter((w) => w.length > 1 && !STOP.has(w));

/** Entries -> (entry -> up to `n` other entries). */
export function similar(entries, n = 3) {
  const docs = new Map(entries.map((e) => [e.id, new Set(words(`${e.name} ${e.text}`))]));
  const used = new Map();
  for (const d of docs.values()) for (const w of d) used.set(w, (used.get(w) || 0) + 1);
  const weight = (w) => Math.log(entries.length / used.get(w)) ** 2;
  const norm = (d) => Math.sqrt([...d].reduce((a, w) => a + weight(w), 0));
  const score = (a, b) => {
    const shared = [...a].filter((w) => b.has(w));
    const sum = shared.reduce((s, w) => s + weight(w), 0);
    return shared.length >= MIN_WORDS && sum ? sum / (norm(a) * norm(b)) : 0;
  };
  return (entry) => entries.filter((e) => e.id !== entry.id)
    .map((e) => ({ e, s: score(docs.get(entry.id), docs.get(e.id)) }))
    .map((x) => ({ ...x, s: x.s >= MIN_SCORE ? x.s : 0 }))
    .filter((x) => x.s || x.e.group === entry.group)
    .sort((a, b) => b.s - a.s || (b.e.stars || 0) - (a.e.stars || 0) || a.e.name.localeCompare(b.e.name, 'en'))
    .slice(0, n).map((x) => x.e);
}
