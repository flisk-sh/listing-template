// kit/ has one source: flisk-sh/listing-template. GEL copies it to every list, and nobody changes a copy (docs/adr/0001 there).
//   node kit/stamp.mjs   in the template, after a change in kit/: writes the new fingerprint to kit/LISTING
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const STAMP = 'LISTING';

/** One fingerprint for the names and contents of every file in the kit. */
export function fingerprint(folder) {
  const dir = fileURLToPath(folder);
  const hash = createHash('sha256');
  const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name !== STAMP)
    .map((f) => relative(dir, join(f.parentPath, f.name)).replaceAll('\\', '/')).sort((a, b) => (a < b ? -1 : 1));
  for (const f of files) hash.update(`${f}\0`).update(readFileSync(join(dir, f))).update('\0');
  return hash.digest('hex').slice(0, 16);
}
export const stampOf = (folder) => readFileSync(new URL(STAMP, folder), 'utf8').trim();

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const kit = new URL('./', import.meta.url);
  writeFileSync(new URL(STAMP, kit), `${fingerprint(kit)}\n`);
}
