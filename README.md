# Listing template

The start of every Flisk list: a website in the look of [Ranker](https://ranker.flisk.si), and a README, both made from small files. It has search, filters, the stars each project gained this week, and a button to add yours.

![Awesome Claude Agents, made with this template](docs/example.jpg)

## Make a list

1. Press **Use this template** on GitHub.
2. In your copy, say its title, the word for many, the word for one, and its address:

   ```sh
   node scripts/setup.mjs "Awesome Fonts" fonts font fonts.flisk.si
   ```

3. Change the words and groups in `kind.mjs`, and add one file for each entry in `docs/fonts/`.
4. Make the README and the website, and look at `dist/index.html`:

   ```sh
   node kit/build.mjs
   bun kit/site.mjs
   ```

There is nothing to install but Node.js and Bun. A merge to main puts the site online, once flisk-sh/secrets has given the repository its Cloudflare token.

## What is where

| | |
| --- | --- |
| `kind.mjs` | The name, the words, the groups and the extra fields. Yours |
| `docs/lists/` | The entries, one file each. Yours |
| `site/` | Files that only your website has. Yours, and not needed |
| `kit/` | The design and the code, the same in every list. Change it here, never in a list ([why](docs/adr/0001-one-kit-for-every-list.md)) |

After a change in `kit/`, run `node kit/stamp.mjs`.

[MIT](LICENSE)
