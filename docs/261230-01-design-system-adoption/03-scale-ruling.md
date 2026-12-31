# Scale ruling — the size vocabulary, superseding the phase .01 raised text

Date: 2026-12-30. Status: ruling. Authority: the human's steering, relayed through the `lean / foreman` run and recorded here verbatim in substance.

This ruling supersedes the conflicting lines of [02-design-system-adoption-plan.01.raised.md](02-design-system-adoption-plan.01.raised.md) ("The sheet is the reference, with no alias"; "No old name, alias, component class, or new token appears in the sheet"; "The `prismjs.css` reads match its pre-edit bytes") where they collide with it. Superseded, not edited — the raised text stands as written history.

## The ruling

The human's steers, seven on this issue, settle the vocabulary:

1. `--q-space-*` is good. The semantic presets — `xs`, `sm`, `md`, `lg` — standardize against the size tokens.
2. `--q-size-*` is good. The numeric scale — `--q-size-1…12` plus `--q-size-content-2/3` — carries the ladder's raw values.
3. `--size-*` is not. Every `--size-{n}` read becomes `--q-size-{n}`, one to one: `gap: var(--size-4)` → `gap: var(--q-size-4)`.
4. Direction of definition: name → scale. `--q-space-xs: var(--q-size-2)`. Never scale → scale, never a mirror block of one name onto the other.
5. No `rem`, no `em` in component CSS — token reads only.
6. The consent banner's token adjustment moves to later stages.

## What this resolves

- The design-systems red ("the invention renamed", R4 breach): the `--q-size-*` scale is sanctioned vocabulary, not invention. R4's "no new tokens" is amended to "no tokens beyond the sheet's two namespaces, `--q-space-*` and `--q-size-*`."
- The raise's "all ten files read new names" holds — the new names are `--q-size-*` and `--q-space-*`.
- The prism collision (`raised:16` no-old-names vs `raised:40` byte-match): the `prismjs.css` reads stay byte-intact, resolved by the scoped compat definitions already landed for names with no equivalent. The shim is R4's literal escape, recorded.

## Boundary

This ruling covers the size vocabulary only. Everything else in the raised record — file ceiling, `toggle()` semantics, theme mechanism, phase boundaries, `DESIGN.md` as conflict winner — stands unchanged.
