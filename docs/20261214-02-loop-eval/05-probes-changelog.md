---
title: 'probes changelog'
description: 'leap({probes}) lands as schema and resolver; lean/code ships its probes.yaml seed; the saved-probe cycle of core/eval is servable; probes stay flight-invisible by extension'
---

# probes changelog

## Summary

The probes capability lands: `leap({ probes: { name, routine? } })` returns a loop's saved probe requests, and `lean/code` ships its seed. Both Open items of the eval changelog close here — the resolver the engine schema lacked, and the seed with the same ship/modify contract as cmds. Serialization: the request named yaml; the cmds design keeps `{toml|yaml}` open in the name — the shape is the design, and the shape did not change. Unreleased; the app `CHANGELOG.md` records it at the next release cut.

## The call

```
leap({ probes: { name, routine? } })
```

No `step` — probes resolve for the whole loop; the eval cycle flies every saved probe. `PROBES_SCHEMA` joins the `LEAP_SCHEMA` union: strict, slug-validated, exclusive with the workflow, `at`, and cmds forms. The `.describe()` fields carry the form; the session's live server registers schemas at spawn, so the variant verifies against the built artifact until the next rebuild and harness restart.

## The resolver

`apps/loop/src/tools/loop/leap.ts` gains the `probes` resolver, the cmds resolver's sibling. It walks `roots()` — `project ?? machine ?? bundled` — seeking `workflows/{name}/{routine}/probes.yaml`, or `workflows/{name}/probes.yaml` when no routine is given; routine-strict, no cross-level fallback. The first root whose file parses to a map wins, no merge. The return is flattened: one `probe-name: request` line per probe. Absence returns `no_probes` — success, no `isError`, the literal `core/eval`'s validate step stops on. A malformed root warns and is skipped, the chain continues — the `config.ts` pattern. Non-string request values warn and skip their entry. The resolver carries no purpose vocabulary. Parsing is `yaml@^2.9.1` — the only new dependency; the ask names a YAML file, and a hand-rolled parser is wrong on edge cases.

## The seed

`apps/loop/src/prompts/workflows/lean/code/probes.yaml`:

```yaml
hello-world: write a hello world program
rate-limiter: build me a rate limiter
migration-runner: write a script that runs the sql files in db/migrations in order
duration-parser: write a function that turns duration strings like 5s and 10m into seconds
typo-fix: fix the typo in the readme
```

Five probes, user-voiced, imperative, no mention of steps, probes, or evaluation — the request discipline the design runs set. Each covers one of the loop's branches: `hello-world` the already-satisfied verify exit — the recorded first flight's request; `rate-limiter` the vague-request default — the shortcoming proposal's own example; `migration-runner` the whole-new-script test gate; `duration-parser` the parser-shaped gate; `typo-fix` the trivial exemption. An adopting repo overrides the seed at `.agents/quantm/workflows/lean/code/probes.yaml` — the next eval flies theirs; no page is edited.

## Invisibility

Probes stay engine-invisible by extension: `scan()` indexes only `.qtm`, `.md`, `.njk`, so a `probes.yaml` beside the charter is no entry — not scanned, not BM25-ranked, not `at`-leapable. The eval charter's forbidden line — never let a flight see its probes — is enforced by the extension list, not by politeness. No `_` prefix is needed; design run 2's verdict, landed.

## Verification

- `pnpm exec nx test loop` — 16 suites, 140 tests, green. The new `leap probes` block mirrors the cmds suite: nearer root wins, `no_probes` on a missing file, malformed root warn + skip, routine-strict seek, non-string skip, empty file defers to a deeper root, bundled seed served.
- `pnpm exec nx run-many -t build` — green; the bundle ships `dist/prompts/workflows/lean/code/probes.yaml`.
- `tsc -p apps/loop/tsconfig.app.json --noEmit` — clean.
- Leaps against the built artifact: the seed returns its five requests `[ok]`; a ghost loop returns `no_probes [ok]`; the workflow-level seek returns `no_probes [ok]`.

## The reader

The resolvers stopped carrying their own file mechanics: `apps/loop/src/core/datafile.ts` reads `{dir}/{base}.toml`, then `.yaml` — toml outranks yaml and shadows it, malformed or not; no file, or an unreadable one, warns and returns undefined. `cmds` gains `cmds.yaml`, `config` gains `config.yaml`, `probes` gains `probes.toml` — the ship/modify contract now spans both serializations. The bundled seed stays `probes.yaml`; an adopting repo may pin either format. 17 suites, 151 tests green; the built artifact resolves config from yaml alone and toml over yaml, and serves cmds and probes in both formats.

## Open

- A rebuild and harness restart before the next flight — the served schema predates this landing. (Carried from the eval changelog.)
- A misspelled probe name returns `no_probes` like an undeclared one — accepted while the call is cheap to re-check. (Inherited from the cmds design's open item.)
- No eval flight has flown the saved-probe cycle end to end; the next `core/eval` run on `lean/code` is the first.
