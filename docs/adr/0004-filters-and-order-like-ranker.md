# 0004. Every list sorts and filters like Ranker

Date: 2026-12-31. Status: accepted. The owner: the lists "should look like ranker with all of the sorting filtering".

## Decision

- The periods Today, This week, This month and This year set the order, the place of a row, its gain and the totals.
- Filters: language, minimum stars, verified, rising, and the groups of the list. Reset clears them.
- Order: rising, most stars, A to Z. The address keeps what was chosen.
- All numbers come from Ranker's `catalog.json` at build time. A control that would change nothing is left out.

## Alternatives

- Ask Ranker from the visitor's browser: each visit would cost a database read on Ranker (its ADR 0007).

## Consequences

- "Today" is as of the last build of a list, not of this minute.
