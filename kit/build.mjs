// README.md is made from the list. Never edit it by hand.
//   node kit/build.mjs          writes README.md (a merge to main and a daily job do this)
//   node kit/build.mjs --check  fails when a file in the list is not right
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { KIND } from '../kind.mjs';
import { ADD_URL, FOLDER, groupsOf, readEntries } from './list.mjs';
import { otherLists } from './lists.mjs';
import { loadCatalog, withNumbers } from './ranker.mjs';

const RAW = 'https://raw.githubusercontent.com/flisk-sh/flisk-emoji/main/apps/small/';
/** Words from other people, safe in a README. */
export const md = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/[\\|[\]`*_]/g, (c) => `&#${c.charCodeAt(0)};`);
const anchor = (t) => t.toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/ /g, '-');
const badge = (e) => (e.slug ? `[![Flisk Ranker](https://ranker.flisk.si/badge/${e.slug}.svg?period=weekly&size=small)](https://ranker.flisk.si/p/${e.slug})` : '');
const code = (e) => (e.repo ? `[Code](https://github.com/${e.repo})` : '');

const card = (e) => `<td width="50%" valign="top">

### ${e.icon ? `<img src="${RAW}${e.icon}.svg" width="28" height="28" align="top" alt=""> ` : e.logo ? `<img src="docs/logos/${e.logo}" width="28" height="28" align="top" alt=""> ` : ''}[${md(e.name)}](${e.site})

${md(e.text)}

${[...KIND.facts(e).map(md), code(e)].filter(Boolean).join(' · ')}

${badge(e)}

</td>`;
function board(items) {
  const rows = [];
  for (let i = 0; i < items.length; i += 2) rows.push(`<tr>\n${items.slice(i, i + 2).map(card).join('\n')}\n</tr>`);
  return `<table>\n${rows.join('\n')}\n</table>`;
}

export function render(entries) {
  const groups = groupsOf(entries);
  const ours = groups.filter((g) => g.by === 'flisk').flatMap((g) => g.items).length;
  const others = entries.length - ours;
  return `<!-- Made by kit/build.mjs from ${FOLDER}. Do not change it here: see CONTRIBUTING.md -->
<div align="center">

<img src="${RAW}${KIND.icon}.svg" width="88" height="88" alt="">

# ${KIND.title}

**${KIND.headline} ${KIND.lede}**

${ours} by [Flisk](https://flisk.si)${others ? `, then ${others} from other people` : ''}.

**[${KIND.site.replace('https://', '')}](${KIND.site}/)**: search the list · **[Add yours](${ADD_URL})**

${groups.map((g) => `[${g.title}](#${anchor(g.title)})`).join(' · ')}

</div>

---

${KIND.about}

${KIND.summary === undefined ? 'The badges come from [Flisk Ranker](https://ranker.flisk.si) and are live: each shows the place of a project this week, by GitHub stars gained.\n\n' : ''}${groups.map((g) => `## ${g.title}\n\n${g.about ? `${g.about}\n\n` : ''}${board(g.items)}`).join('\n\n')}

## More lists

| List | What it is for |
| --- | --- |
${otherLists.map((l) => `| [${l.title}](${l.repo}) | ${l.what} |`).join('\n')}

## Before you use one

${KIND.care}

## Add yours

One small file, in your browser, and nothing to install: **[add yours](${ADD_URL})**. After it is merged, it is here and on [${KIND.site.replace('https://', '')}](${KIND.site}/). [CONTRIBUTING.md](CONTRIBUTING.md) explains each field and what we accept.

[MIT](LICENSE)
`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const check = process.argv[2] === '--check';
  try {
    const entries = readEntries();
    if (check) console.log(`${entries.length} entries are written correctly`);
    else writeFileSync(new URL('../README.md', import.meta.url), render(withNumbers(entries, await loadCatalog())));
  } catch (e) {
    // A file from outside decides what is in these words, so a line break in them must not look like a line of ours.
    for (const line of e.message.split('\n')) console.error(line.replace(/[\r\n]+/g, ' '));
    process.exitCode = 1;
  }
}
