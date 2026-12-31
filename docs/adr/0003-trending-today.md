# 0003. A list can show what is trending today

Status: Accepted (2026-12-31). The owner asked for trending on the apps, MCP servers and skills sites.

## Decision

A list whose `kind.mjs` has `rising` (a kind in Flisk Ranker) shows "Trending today" under its heading: up to eight repositories of that kind that gained the most stars today, read in the browser from `ranker.flisk.si/api/trending?kind=`. They are not the list's entries, and the page says so. With no answer the page stays as it was.

## Consequences

New each day without a deploy. Search engines may not see it. The visitor's browser asks Ranker and GitHub.
