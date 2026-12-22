---
paths:
  - "src/content/**"
  - ".pages.yml"
  - "HANDLEIDING.md"
  - "src/lib/{schema,controle,types,talen,troepen,plaatsen}.mjs"
  - "src/content.config.ts"
---

# Content and the editing forms

- A field exists in three places that must agree: the form in `.pages.yml`, the rule in `src/lib/schema.mjs` and, when the editor has to know about it, `HANDLEIDING.md`. New fields are optional and their page section stays hidden while they are empty.
- Labels and help texts in `.pages.yml` are for someone who knows bunkers, not computers: plain Dutch, with an example.
- Languages: the base field is Dutch, then `<field>_en` and `<field>_fr`. A machine translation goes in the item's `concept` list until the editor has checked it; never clear that list yourself.
- Pages CMS rewrites a file when it saves, so don't rely on YAML comments or key order in `src/content/`.
- Troop names stay as in the source. Spellings of one unit are merged for display only, in `src/lib/troepen.mjs`; add an alias there only when it is clearly the same unit, and otherwise ask in `REVIEW.md`.
- Check messages in `controle.mjs` end up in a GitHub issue and are forwarded to the editor: Dutch, no jargon, say what to do.
