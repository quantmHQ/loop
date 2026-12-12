# Template Entries and the at Form: Changelog

## Changed

- `apps/loop/src/tools/loop/addresses.ts` is now `apps/loop/src/tools/loop/entries.ts`.
- `Address` is now `Entry`. Its field `segments` is now `at`.
- The constant `PROMPTS` is now `BUNDLE`. The module `core/prompts.ts` keeps its name, so the two names no longer collide.
- The alias `homes` is deleted. `roots()` is the only root resolver. Parameters and local variables that hold the resolved list use the name `dirs`.
- `list()` is now `scan()`. `invert()` is now `name()`. The private `compose` in `leap.ts` is now `seek()`.
- `PATH_SCHEMA` is now `AT_SCHEMA`. The free-form call form is now `{ at: string[] }`.
- `Entry.leap` for a file under `workflows/` always uses the named form. The `{ at }` fallback at the end of `invert` is removed.
- The `not_found` text now echoes the call as JSON. The `did you mean` line returns the `leap` of the nearest `Entry`.

## Behaviour

- Workflow calls and workflow matches do not change.
- A free-form call changes from `{ path }` to `{ at }`. This applies to the `leap` input and to the `loops` output. It is a wire break.
- `not_found` output for a bad workflow call:

```text
not_found: {"name":"lab","step":"phaze"}
did you mean: {"name":"lab","step":"observe"}
```

- `not_found` output for a bad free-form call:

```text
not_found: {"at":["references","glossry"]}
did you mean: {"at":["references","glossary"]}
```

- The `did you mean` line is omitted when no entry exists.

## Verification

- `pnpm nx test @quantm.io/loop`: pass. 16 suites, 127 tests.
- `pnpm nx run-many -t build typecheck lint -p @quantm.io/loop`: pass.
- A search of `apps/loop/src` finds no `addresses`, `Address`, `PROMPTS`, `homes`, `PATH_SCHEMA`, or `Entry.segments`.

## Notes

- New tests in `entries.spec.ts` pin two rules. A `workflows/**` entry always has `name` in its `leap`; any other entry always has `at`. `name(entry.at)` returns `entry.leap` for every entry.
- `leap.spec.ts` adds a test for the `{ at }` failure echo.
- `README.md` and `.agents/skills/standards/references/file-naming.md` use the new term `entries`.
