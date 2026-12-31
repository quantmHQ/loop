# package fix changelog

## Summary

The [package audit](05-package-audit.md) is closed across its six stages. The package now imports through one alias, exports one namespace per module, and carries no comment outside the ADR-mandated guard.

Three things changed for anything that imports the package by path:

- Cross-directory imports are `~/…`, resolved from `apps/loop/src`. No import carries a `.js` extension or climbs with `../`.
- Every module exports one namespace. Tool callbacks are `<module>.run`.
- Five directories have a barrel: `core`, `install`, `tools/loop`, `tools/docs`, `tools/okf`.

Six behaviours moved. They are listed under [What it cost](#what-it-cost).

## What changed

### Imports

| Setting              | Value                                                                                                           | Where                                                     |
| -------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Type resolution      | `paths: { "~/*": ["./src/*"] }` in the project tsconfig; `tsconfig.app.json` and `tsconfig.spec.json` extend it | [tsconfig.json](../../apps/loop/tsconfig.json)            |
| Compile-time rewrite | `jsc.paths` with `baseUrl: "."`                                                                                 | [.swcrc:14](../../apps/loop/.swcrc#L14)                   |
| Test resolution      | `moduleNameMapper: { '^~/(.*)$': '<rootDir>/src/$1' }`                                                          | [jest.config.cts:17](../../apps/loop/jest.config.cts#L17) |
| tsx commands         | `tsx src/dx/sync.ts …`, run from the project root                                                               | [project.json:32](../../apps/loop/project.json#L32)       |

swc rewrites `~/core/prompts` to a relative `require` in `dist`, so the published package carries no alias at runtime. The alias is declared once, in the loop app's project tsconfig. The `build`, `loopback` and `sync-status` targets run from `apps/loop`, so tsx loads that tsconfig; `sync` derives the workspace root from its own location at [sync.ts:8](../../apps/loop/src/dx/sync.ts#L8).

Siblings import each other directly. A module imports another directory through that directory's barrel. No barrel exists at `tools/`: `docs` and `okf` both export `search`, `show`, and `idx`. No barrel exists at `dx`: nothing outside it imports it.

### Namespaces

Functions are private to their module and reached through one `export const`. Types and `UPPER_SNAKE` constants stay direct exports.

| Module                                                           | Surface                                                                                                   | Before                                               |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `config`                                                         | `file`, `collect`, `read`, `resolve`, `load`, `paths`, `discover`, `exists`; `WARN`                       | `resolveConfig`, `resolvePath`, `loadConfig`         |
| `datafile`                                                       | `read`, `record`, `table`                                                                                 | direct exports                                       |
| `files`                                                          | `tree`, `gap`, `drift`, `stamp`, `keep`                                                                   | three walks, two diffs, two caches                   |
| `markdown`                                                       | `meta`, `split`, `refs`, `covers`, `clip`, `list`, `miss`, `page`; `CLAIM`                                | direct exports, no page reader                       |
| `prompts`                                                        | `env`, `render(dirs)`, `agent(client, dirs)`; `BUNDLE`                                                    | `render` and `agent` took an environment             |
| `entries`                                                        | `locate`, `roots`, `installed`, `call`, `scan`                                                            | `name`, plus a `stat` wrapper                        |
| `leap`, `loops`, `search`, `show`, `path`, `docs`, `okfs`, `log` | `run`                                                                                                     | direct callbacks                                     |
| `next`                                                           | `run`, `allocate`                                                                                         | direct exports                                       |
| `args`                                                           | `parse`                                                                                                   | direct export                                        |
| `detect`                                                         | `harness`, `agy`                                                                                          | `detect`, `antigravity`                              |
| `edit`                                                           | `read`, `entry`, `same`, `state`, `put`, `patch`                                                          | direct exports                                       |
| `plan`                                                           | `tree`, `make`                                                                                            | `plan`, `workflows`, `workflowsCopy`                 |
| `report`                                                         | `panel`                                                                                                   | direct export                                        |
| `run`                                                            | `spot`, `go`                                                                                              | `spot`, `run`                                        |
| `sources`                                                        | `read`, `diff`, `stamped`, `marked`, `write`                                                              | plus `path`                                          |
| `sync`                                                           | `up`, `assemble`, `drift`, `audit`, `broken`, `assembled`, `uncovered`, `status`, `load`, `stamp`, `skip` | `walk`, `posix`, `sha`, `promotion`, `links`         |
| `hunt`                                                           | `find`, `cover`                                                                                           | one copy in `docs/search.ts`, one in `okf/search.ts` |
| `rule`                                                           | `one`                                                                                                     | four inline exactly-one refinements                  |

`version()` is the constant `VERSION` ([version.ts:8](../../apps/loop/src/install/version.ts#L8)).

Two files are gone. `core/renderer.ts` is the `Loader` class and `env` in [prompts.ts](../../apps/loop/src/core/prompts.ts). `tools/loop/kind.ts` is `kind` in [loops.ts](../../apps/loop/src/tools/loop/loops.ts), with `Kind` derived from `KIND` at [schemas.ts:52](../../apps/loop/src/tools/loop/schemas.ts).

### Shared code

| Construct                         | Replaces                                                                 | Where                                                                                                              |
| --------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `config.file(base, scope)`        | the location declared in `config.ts` and again in `sources.ts`           | [config.ts:121](../../apps/loop/src/config.ts#L121)                                                                |
| `config.collect(raw, file, warn)` | the installer's own TOML parse and its silent drop                       | [config.ts:78](../../apps/loop/src/config.ts#L78)                                                                  |
| `files.tree(dir)`                 | the recursive walk in `prompts.ts`, `plan.ts`, `sync.ts`                 | [files.ts:33](../../apps/loop/src/core/files.ts#L33)                                                               |
| `files.gap`, `files.drift`        | changed/added/gone beside stale/missing                                  | [files.ts:45](../../apps/loop/src/core/files.ts#L45), [:58](../../apps/loop/src/core/files.ts#L58)                 |
| `files.keep(find, miss, build)`   | the mtime cache in both indexes                                          | [files.ts:69](../../apps/loop/src/core/files.ts#L69)                                                               |
| `markdown.page(file, root)`       | the same field derivation in both indexes                                | [markdown.ts:128](../../apps/loop/src/core/markdown.ts#L128)                                                       |
| `markdown.clip`, `list`, `miss`   | `clip`, the section list, the section-miss reply, each twice             | [markdown.ts:125](../../apps/loop/src/core/markdown.ts#L125)                                                       |
| `hunt.find`, `hunt.cover`         | `find` and `cover`, each twice                                           | [hunt.ts:43](../../apps/loop/src/tools/hunt.ts#L43)                                                                |
| `rule.one(keys, error)`           | the exactly-one refinements in search, show, `docs`, `okfs`              | [rule.ts:9](../../apps/loop/src/tools/rule.ts#L9)                                                                  |
| `ROOTS`                           | the default roots declared in `config.resolve` and again in `sources.ts` | [config.ts:61](../../apps/loop/src/config.ts#L61)                                                                  |
| `edit.put`                        | the backup-and-mkdir writes in `patch` and `sources.write`               | [edit.ts:56](../../apps/loop/src/install/edit.ts#L56), [sources.ts:63](../../apps/loop/src/install/sources.ts#L63) |

`ranker.rank` weighs each term once per document and reads the frequency from those weighings ([ranker.ts:64](../../apps/loop/src/core/ranker.ts#L64)). `plan` folds state in one `fold` ([plan.ts:114](../../apps/loop/src/install/plan.ts#L114)). `loops` keeps one map by id ([loops.ts:44](../../apps/loop/src/tools/loop/loops.ts#L44)). `report.panel` zips the two arrays once ([report.ts:33](../../apps/loop/src/install/report.ts#L33)).

### Types

| Before                | After                    | Reason                                         |
| --------------------- | ------------------------ | ---------------------------------------------- |
| `Record` (docs index) | `Dossier`                | beside the built-in                            |
| okf `Index`           | `Bundle`                 | a different shape from the docs `Index`        |
| leap `Hit`            | `Kept`                   | a different shape from the ranker `Hit`        |
| okf log `Entry`       | `Change`                 | a different shape from `entries.Entry`         |
| plan `Kind`           | `Target`                 | a different shape from the loop `Kind`         |
| report `Mark`         | `Glyph`                  | a different shape from the sync manifest entry |
| sync `Mark`, `Audit`  | `Stamp`, `Gap`           | one shape per name                             |
| `Raw`, `Table`        | `Table`                  | same shape, declared twice                     |
| `Spot` (plan)         | `Spot` (detect)          | same shape, declared twice                     |
| `Matches`             | `LoopsOutput['matches']` | no consumer                                    |
| `RankedDoc.path`      | `RankedDoc.at`           | it holds id tokens                             |
| `Seed.text`           | `Seed.out`               | it holds bytes                                 |
| `Padding.record`      | `Padding.rec`            | a width named like a record                    |

Repeated inline generics are named: `Table`, `Keys`, `Tree`, `Signatures`, `Mirror`. Every function-typed parameter is a named `type`.

### Comments

Of 131 comment lines in 27 files, three remain: the guard ADR-261219-02 mandates at [plan.ts:78](../../apps/loop/src/install/plan.ts#L78). The `main.ts` shebang stays.

### Lint

[`apps/loop/.oxlintrc.json`](../../apps/loop/.oxlintrc.json) turns on `eslint/no-shadow` and `import/no-cycle`, and guards the layering with `eslint/no-restricted-imports`, one override per layer:

| Layer       | May not import                             |
| ----------- | ------------------------------------------ |
| `config.ts` | `~/tools`, `~/install`, `~/dx`             |
| `core`      | `~/config`, `~/tools`, `~/install`, `~/dx` |
| `tools`     | `~/install`, `~/dx`                        |
| `install`   | `~/tools`, `~/dx`                          |
| `dx`        | `~/tools`                                  |

Each group names the bare barrel beside its `/**`; `~/install/**` alone does not match `~/install`.

`install/run.ts` no longer imports `tools`. `main.ts` resolves the roots and hands them to `run.go(spot, dirs)` at [main.ts:117](../../apps/loop/src/main.ts#L117).

## What it cost

- Code that deep-imports `dist/` by the old names breaks: `loadConfig`, `scan`, `renderer`, `version`, the bare tool callbacks, and `promotion` and `links` in `dist/dx/sync.js`.
- Spec files derive a callback's context type from `typeof search.run`, not `typeof search`.
- The code diff is 61 files, 1079 insertions, 1351 deletions.

Behaviours that moved:

| Change                                                    | Effect                                                                                             | Where                                                                                              |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `entries.stat` is gone                                    | A root the process cannot read throws at `roots()`. A missing root is still absent.                | [entries.ts:25](../../apps/loop/src/tools/loop/entries.ts#L25)                                     |
| `config.resolve` takes `root`                             | `main.ts` hands it the located root. No tool output changes.                                       | [config.ts:140](../../apps/loop/src/config.ts#L140), [main.ts:56](../../apps/loop/src/main.ts#L56) |
| The installer reads its config through `datafile.read`    | `.toml` outranks `.yaml`. A malformed file warns and reads as absent, where it threw.              | [sources.ts:16](../../apps/loop/src/install/sources.ts#L16)                                        |
| A bad `okf.path` or `adrs.path` in the installer's config | Warns, naming file and key. It was dropped without a warning.                                      | [config.ts:78](../../apps/loop/src/config.ts#L78)                                                  |
| Ties sort by `localeCompare`                              | Same order for claim-shaped ids. Ids that mix `_` with `/` may order differently under ICU.        | [ranker.ts:102](../../apps/loop/src/core/ranker.ts#L102)                                           |
| `sync.audit` and `sync.assembled` return `Gap`            | `{ changed, added }`. The status text is unchanged: `stale`, `missing`.                            | [sync.ts:186](../../apps/loop/src/dx/sync.ts#L186)                                                 |
| The `[leap]` template-miss warning                        | Prints the message. It no longer prints the error object.                                          | [leap.ts:215](../../apps/loop/src/tools/loop/leap.ts#L215)                                         |
| A repeated query term weighs once                         | A query that repeats a word scores the same as the word once. Scores change only for such queries. | [ranker.ts:65](../../apps/loop/src/core/ranker.ts#L65)                                             |

## Decisions

- Ruling: the alias is a tsconfig `paths` entry in `apps/loop/tsconfig.json`. It is not a `package.json` `imports` map and not a workspace-base setting.
- Ruling: swc rewrites the alias at compile time. `dist` resolves without a runtime alias, a bundler, or a rewrite step.
- Ruling: all comments go except the ADR-mandated guard.
- Ruling: rows G and H close without an okf compiler refresh. The compiler runs on its own schedule.
- Row D is two constructs, not one. `promotion` is a symmetric diff. `audit` and `assembled` ask whether every rendered file is present and fresh; `dist` holds more than the render. A symmetric diff reported the plugin mirror as `gone`, 19 files. The one-sided check is `files.gap`.
- Row F stops at `patch` and `sources.write`. `sync` keeps its own writer: `put` backs up an existing file, and `sync` writes into the seed tree and `dist`, where `.bak` files would be bundled.
- Row 22 resolves as not dead. `.default(5).optional()` yields `number | undefined` in the callback, so `limit ?? 5` stays.
- Two fallbacks stay against row 21's ruling: `keys.title ?? ''` and `keys.description ?? ''` at [loops.ts:24](../../apps/loop/src/tools/loop/loops.ts#L24). `Keys` is `Record<string, string>`, but a loop's frontmatter can omit both. Without the fallback `about` would be `undefined` where the output schema requires a string.
- `edit.same` keeps an array branch at [edit.ts:28](../../apps/loop/src/install/edit.ts#L28). `datafile.record` rejects arrays. Replacing the guard with it would compare the recorded server `command` arrays by reference and report every server config as a conflict.
- `prompts.agent` takes `(client, dirs)` and builds its own environment. No caller outside `main.ts` builds one.
- `version()` is a module constant. It read one file once; the lazy cache guarded nothing.
- `report.spec.ts` strips ANSI codes with `stripVTControlCharacters` from `node:util`. The hand-rolled regex held a control character and failed `no-control-regex`.
- The docs index gains `refs` on `Dossier`. `hunt.cover` needs one cited unit per record.
- `Space.njk` is `Space.env`. The environment has one name.
- `ranker.rank` deduplicates query terms before the 50-term cap. A raw multiplier on a repeated word is not BM25: the query-term factor saturates, and a score should follow the query's distinct words, not how the sentence was phrased.
- The layering is a lint rule, not a convention. 04 and 05 recorded that nothing guarded it. The one edge that violated it, `install` importing `tools`, is removed rather than exempted.
- `Config.okf`, `Config.adrs`, `Result.content` and `Result.structuredContent` name their shapes: `Root`, `Text`, `Named`.

## Risks

- The published package has no semver signal for the deep-import break. `main` in `package.json` is unchanged.
- The okf specs do not run: Jest ignores them ([jest.config.cts:20](../../apps/loop/jest.config.cts#L20)). Their imports and calls were re-pointed and typecheck. Their behaviour is not asserted against this repository.
- `nx test` passes with no test: `passWithNoTests: true` at [project.json:95](../../apps/loop/project.json#L95). In this environment nx also hides run-commands output. `--output-style=static` shows the Jest summary.
- `.swcrc` sets `baseUrl: "."`, relative to `apps/loop`. The swc CLI must run from the project root, as the nx executor does. `sync` writes under the workspace root it derives from its location; `dist/dx/sync.js` is not an entry and would derive the wrong root if it were run.
- `localeCompare` depends on the host's ICU. Node ships full ICU by default.
- `nx loopback` and the interactive `--install` flow were not run. Loopback is gated on a sanctioned eval.
- Two knowledge pages are stale by name, as 04 recorded: [filesystem.md:95](../../.okfs/domains/knowledge-graphs/sources/filesystem.md#L95) and [control-plane.md:73](../../.okfs/domains/control-plane.md#L73). This change adds to that backlog.

## Verification

- `pnpm exec nx test loop`: 19 suites, 202 tests, uncached. The baseline was 20 suites, 201 tests. `kind.spec.ts` holds three tests; they are one test in `loops.spec.ts`. Three tests are new.
- `pnpm exec nx run-many -t build`: green. `tsc --build --emitDeclarationOnly`: exit 0. `oxfmt --check`: clean. `nx lint` and `oxlint`: exit 0, with `no-shadow`, `no-cycle` and the layering overrides on. Each forbidden edge was probed with a deliberate violating file and reported; a same-layer import was probed and passed. `nx sync-status`: `none`, `fresh`, `resolved`, `stamped`, `fresh`.
- `edit.same` on arrays has a test at [edit.spec.ts:53](../../apps/loop/src/install/edit.spec.ts#L53). It fails when the array branch is replaced by a reference check.
- The query-term dedupe has a test in `ranker.spec.ts`. It fails when the dedupe is reverted.
- The installer's warning has a test at [sources.spec.ts:20](../../apps/loop/src/install/sources.spec.ts#L20). It fails when the warner is silenced.
- The built server, started from the repository root and from `apps/loop`, lists its four tools and answers `loops`, `leap`, `docs`, and `okfs`. stderr stayed empty in both runs.
- `dist/main.js` contains no `~/` specifier. `dist/plugin/plugin.json` carries the package version through `VERSION`.
- Each row of the audit's tables was checked against the tree: zero `.js` extensions, zero `../` imports, three comment lines, zero direct function exports.

## Opportunities

Observed and not implemented:

- `okf/idx.ts` keeps a private `links` at [okf/idx.ts:32](../../apps/loop/src/tools/okf/idx.ts#L32), beside `sync.broken`. They answer different questions.

## References

- [05 — package audit](05-package-audit.md): the rows this change closes.
- [04 — opportunities changelog](04-opportunities-changelog.md): the namespace ruling, the docs/okf boundary.
- [03 — audit fix changelog](03-audit-fix-changelog.md): the guard ruling, the dead-fallback ruling.
- [ADR-261217-05 — saner configs](../261217-05-saner-configs/index.md): the warn policy and the format pairing.
- [ADR-261219-02 — claude skills served](../261219-02-claude-skills-served/index.md): the mandated comment.
