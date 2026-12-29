// Turns a new copy of the template into a list:
//   node scripts/setup.mjs "Awesome Fonts" fonts font fonts.flisk.si
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const [title, id, one, host] = process.argv.slice(2);
if (!title || !/^[a-z0-9-]+$/.test(id ?? '') || !/^[a-z0-9-]+$/.test(one ?? '') || !/^[a-z0-9.-]+\.[a-z]+$/.test(host ?? '') || /['\r\n\\]/.test(title)) {
  console.error('Say the title, the word for many, the word for one, and the address:\n  node scripts/setup.mjs "Awesome Fonts" fonts font fonts.flisk.si');
  process.exit(1);
}
const change = (file, pairs) => {
  let text = readFileSync(file, 'utf8');
  for (const [from, to] of pairs) {
    if (!text.includes(from)) throw new Error(`${file} has no "${from}". Is this list set up already?`);
    text = text.replaceAll(from, to);
  }
  writeFileSync(file, text);
};
const short = title.replace(/^Awesome /, '');
change('kind.mjs', [
  ["id: 'lists', // the folder docs/lists/ and the file /lists.json", `id: '${id}', // the folder docs/${id}/ and the file /${id}.json`], ["one: 'list'", `one: '${one}'`],
  ["'Awesome Flisk Lists'", `'${title}'`], ["name: 'Lists'", `name: '${short}'`], ['flisk-sh/listing-template', `flisk-sh/${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`], ['list.example.com', host],
]);
change('wrangler.toml', [['list.example.com', host], ['flisk-lists-site', `flisk-${id}-site`]]);
change('.github/workflows/deploy.yml', [['list.example.com', host], ['/llms.txt 200 Ranker', `/llms.txt 200 ${short}`], ['/lists.json 200 ranker', `/${id}.json 200 ${id}`]]);
change('CONTRIBUTING.md', [['docs/lists/', `docs/${id}/`], ['# Add a list', `# Add a ${one}`], ['list.example.com', host]]);
change('PRIVACY.md', [['list.example.com', host]]);
rmSync('docs/lists', { recursive: true });
mkdirSync(`docs/${id}`, { recursive: true });
console.log(`Now: the words and groups in kind.mjs, and the first files in docs/${id}/. Then: node kit/build.mjs && node --test`);
