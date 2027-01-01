// The list: one file for each entry in docs/<kind>/ (docs/adr/0001). The name of the file is the id.
import { readdirSync, readFileSync } from 'node:fs';
import { KIND } from '../kind.mjs';

const here = (p) => new URL(p, import.meta.url);
export const FOLDER = `docs/${KIND.id}/`;
const FIELDS = ['name', 'text', 'site', 'repo', 'group', 'icon', ...Object.keys(KIND.fields)];
const ADDRESS = /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/[\w./~-]*)?$/i;
export const isText = (v, max) => typeof v === 'string' && v.trim() === v && v.length > 0 && v.length <= max && !/[\r\n]/.test(v);

/** What is wrong with an entry, in words that say what to change. */
export function problemsOf(id, e) {
  if (e === null || typeof e !== 'object' || Array.isArray(e)) return ['the file holds one object, { ... }'];
  const bad = [];
  const need = (ok, words) => { if (!ok) bad.push(words); };
  need(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id), `the name of the file: small letters, digits and hyphens, such as my-${KIND.one}.json`);
  for (const key of Object.keys(e)) need(FIELDS.includes(key), `"${key}" is not a field. The fields are ${FIELDS.join(', ')}`);
  const longest = KIND.nameLength ?? 40;
  need(isText(e.name, longest), `"name": up to ${longest} characters`);
  need(isText(e.text, 140) && /[.?!]$/.test(e.text), '"text": one or two short sentences, up to 140 characters, with a full stop at the end');
  need(typeof e.site === 'string' && ADDRESS.test(e.site), '"site": its https address, without a query');
  if (e.repo !== undefined) need(typeof e.repo === 'string' && /^\w[\w.-]*\/\w[\w.-]*$/.test(e.repo), '"repo": owner/name on GitHub');
  const group = KIND.groups.find((g) => g.title === e.group);
  need(group, `"group": one of ${KIND.groups.map((g) => g.title).join(', ')}`);
  if (e.icon !== undefined) need(typeof e.icon === 'string' && /^[a-z0-9-]+$/.test(e.icon) && group?.by === 'flisk', '"icon": only for Flisk\'s own. Others get their first letter');
  for (const [key, [ok, words]] of Object.entries(KIND.fields)) need(ok(e[key]), `"${key}": ${words}`);
  return bad;
}

const byName = (a, b) => a.name.localeCompare(b.name, 'en');

/** Every entry with its id, in the order of its name. Throws with everything that is wrong. */
export function readEntries(folder = here(`../${FOLDER}`)) {
  const bad = [];
  const entries = readdirSync(folder).sort((a, b) => (a < b ? -1 : 1)).map((file) => {
    const id = file.replace(/\.json$/, '');
    try {
      if (!file.endsWith('.json')) throw new Error('its name has to end with .json');
      const e = JSON.parse(readFileSync(new URL(file, folder), 'utf8'));
      bad.push(...problemsOf(id, e).map((p) => `${FOLDER}${file}: ${p}`));
      return { id, ...e };
    } catch (e) {
      bad.push(`${FOLDER}${file}: this cannot be read (${e.message})`);
      return { id, name: id };
    }
  });
  const seen = new Map();
  for (const e of entries) {
    const site = String(e.site).toLowerCase().replace(/\/$/, '');
    if (e.site && seen.has(site)) bad.push(`${FOLDER}${e.id}.json: "site" is the same as in ${seen.get(site)}.json`);
    seen.set(site, e.id);
  }
  if (bad.length) throw new Error(bad.join('\n'));
  return entries.sort(byName);
}

export const groupsOf = (entries) => KIND.groups.map((g) => ({ ...g, items: entries.filter((e) => e.group === g.title) })).filter((g) => g.items.length);

const EXAMPLE = { name: `My ${KIND.one[0].toUpperCase()}${KIND.one.slice(1)}`, text: 'What a person can do with it, in one short sentence.', site: 'https://example.com', repo: 'me/my-repository', group: KIND.groups.at(-1).title, ...KIND.example };
/** GitHub's page for a new file, with an example in it. GitHub makes the copy of the repository and the pull request. */
export const ADD_URL = `https://github.com/${KIND.repo}/new/main?filename=${encodeURIComponent(`${FOLDER}my-${KIND.one}.json`)}&value=${encodeURIComponent(`${JSON.stringify(EXAMPLE, null, 2)}\n`)}`;
