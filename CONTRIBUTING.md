# Add a list

One small file. You can do it in your browser, and there is nothing to install.

1. Press **Add yours** at the top of the [README](README.md). GitHub opens a new file with an example, and asks to make your own copy of the repository: say yes.
2. Change the name of the file. It becomes the id, such as `docs/lists/my-list.json`.
3. Fill in the fields, then press **Commit changes** and **Create pull request**.

A check reads your file and says what to change if something is wrong. A person looks at each new entry. After the merge it is in the README and on [list.example.com](https://list.example.com/). Do not change `README.md` yourself.

| Field | What to write |
| --- | --- |
| `name` | The name people know, up to 40 characters |
| `text` | What a person can do with it, in plain words. Up to 140 characters, with a full stop |
| `site` | Its https address, without a query |
| `repo` | You can leave it out. Its code on GitHub, as `owner/name`. [Flisk Ranker](https://ranker.flisk.si/submit) counts its stars |
| `group` | `Community lists`. The other groups are for our own |

## What we accept

- It works today, and a person can try it without talking to sales.
- The text says what it does, not that it is the best.
- It is about one subject, and somebody looks after it.
- One entry for each project.

We say no to something that hides what it does with a person's data, asks for a password of another service, or exists to deceive or harm people.

## Change the code

`node --test` and `node kit/build.mjs --check` need no install. `bun kit/site.mjs` makes the website in `dist/`. The decisions are in [docs/adr](docs/adr).
