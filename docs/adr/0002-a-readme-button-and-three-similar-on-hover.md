# 0002: A README button, and three similar entries on hover

Status: accepted, 2026-12-29. The owner asked for both on every Flisk list, after they were built for Ranker ([0011](https://github.com/flisk-sh/awesome-github-repos/blob/main/docs/adr/0011-the-readme-is-read-from-github-when-the-page-opens.md) and [0012](https://github.com/flisk-sh/awesome-github-repos/blob/main/docs/adr/0012-three-alternatives-on-hover.md) there).

## Decision

1. **A row with a repository has a README button.** The visitor's browser asks GitHub for the README as HTML and shows it over the list. Nothing is stored.
2. **The frame it is shown in cannot run scripts or send forms**, and loads only pictures and video.
3. **Resting the pointer or the keyboard on a row shows up to three similar entries** of the same list. They are worked out when the site is built: first by shared words, then the most starred of the same group. No script and no request.

## Considered options

- **A page per entry with the README in it.** A list has no page per entry, and the build would read every README each day.
- **Link to the entry's page on Ranker.** It shows the README already, but takes the visitor away, and not every entry is on Ranker.
- **Only shared words, as on Ranker.** In a list of a few dozen entries most rows would show nothing.

## Consequences

- The site's content rule now lets pictures and video load from any https address, and lets the page ask api.github.com. A README's pictures need it.
- GitHub allows 60 README requests an hour to a visitor who is not signed in. Over that, the box says so.
- A touch screen has no hover.
