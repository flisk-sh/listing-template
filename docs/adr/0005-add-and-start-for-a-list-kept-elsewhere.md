# 0005: A list can point "Add yours" elsewhere, and show a box above its list

Status: accepted, 2027-01-01

## Context

The skills keep their entries in `catalog/` and `listings/` of the repository awesome-claude-skills, not in `docs/skills/`, and their "Add yours" leads to that repository's README. The kit assumed one folder per list and a page that opens on the list.

## Decision

1. **`KIND.add`** is the page "Add yours" leads to. Without it, the page leads to a new file in `docs/<id>/`, as before.
2. **`KIND.start`** is HTML of a box above the list, such as "Start here". It is empty unless a list sets it.
3. **`shell()` is exported**, so that a list can make its own pages (the skill page) with the look of the kit.

Nothing changes for the lists that do not set these fields.

## Consequences

- The kit of every list is copied again after this change (`rm -rf kit && cp -r`), with a new fingerprint in `kit/LISTING`.
- A list that sets `add` must still check its own entries.
