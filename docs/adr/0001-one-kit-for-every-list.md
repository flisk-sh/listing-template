# 0001: One kit for every list

Status: accepted, 2026-12-29. The owner asked for this template, in the look of Ranker. The plan for all lists is [ADR-0020](https://github.com/flisk-sh/.github/pull/137) in flisk-sh/.github.

## Context

GitHub copies a template once. A later change of the design does not reach the lists that were made from it.

## Decision

1. **`kit/` is the same in every list.** It has the look, the search, and the scripts that make the README and the website. `kit/LISTING` holds its fingerprint, and a test fails when somebody changes a copy.
2. **A list owns `kind.mjs`, its entries in `docs/<id>/`, and `site/`** for files that only its website has.
3. **The look comes from ranker.flisk.si:** black, thin lines, a blue glow, numbered rows. It opens dark, and a button switches to light, because the older lists had light colours too. The choice stays in the browser.
4. **The entries come right after the search box,** the ones that gained the most stars this week first. An entry without a number from Ranker has no place number, because we did not measure it.
5. **The website is static files.** A visit costs no Worker request, and nothing is installed.
6. **The menu of lists is one file,** `kit/lists.mjs`.

## Alternatives

- **A package on npm.** It needs a publishing token and a release for each small fix.
- **portal-template.** It is a React app for signed-in work. A public list needs plain pages.

## Consequences

- Until GEL brings the kit to the lists, a change is copied by hand.
- A mistake in the kit reaches every list, so look at one real list before a change is merged here.
