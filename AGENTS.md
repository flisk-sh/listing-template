# AGENTS.md

One file in `docs/<id>/` is one entry. `kind.mjs` holds what is special about this list. `site/`, if it exists, holds files that only this list's website has.

`kit/` is the design and the code of every Flisk list ([ADR 0001](docs/adr/0001-one-kit-for-every-list.md)). It is changed only in flisk-sh/listing-template, followed there by `node kit/stamp.mjs`. In a list, never change it.

Before you push: `node kit/build.mjs --check` and `node --test`. `bun kit/site.mjs` makes the website in `dist/`. Look at it at 390 and 1280 pixels.
