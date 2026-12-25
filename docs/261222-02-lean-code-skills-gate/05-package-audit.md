# package audit: skills, duplicates, dead code

## Summary

The [skills gate](03-audit-fix-changelog.md) closed its classes in `leap.ts` and in the three core namespaces. The rest of the package predates it and carries the same classes: 24 violations of the loaded skills, and 22 places where one construct would replace several.

The largest are not single files:

- The namespace ruling from [04](04-opportunities-changelog.md) is applied to four modules. Nineteen files still export functions directly.
- The quantm config file has no single owner. Its location is declared twice and its TOML is parsed in four places, with two different policies for a bad value.
- The recursive directory walk is written three times, the tree diff twice in two vocabularies, and the file-with-backup write four times.

Three points are undecided and gate the work. They come first.

## Undecided

| # | Point | Sides |
|---|---|---|
| 1 | Comments. 131 comment lines sit in 27 of 31 non-spec files | `standards` rule 3: no comments unless asked. [02](02-skills-audit.md) ruled that docblock style matches the repo's, and [ADR-261219-02](../261219-02-claude-skills-served/index.md) mandates the guard comment at [plan.ts:81](../../apps/loop/src/install/plan.ts#L81) |
| 2 | Scope of the namespace ruling | [04](04-opportunities-changelog.md) rules one namespace per module, then lists four files with direct exports, all in core. Package-wide, row 20 is about 50 exports in 19 files. Core-only, it is 10 |
| 3 | Does this change end with an okf compiler refresh | 04 names two stale pages: [filesystem.md:95](../../.okfs/domains/knowledge-graphs/sources/filesystem.md#L95) and [control-plane.md:73](../../.okfs/domains/control-plane.md#L73). Rows 10 and 20 rename and move code and would add to that backlog |

Settled and not reopened: the docs/okf boundary in [04](04-opportunities-changelog.md). Rows G and H stop where it stops.

## Violations

Paths are relative to `apps/loop/src`.

### Naming

| # | Violation | Rule | Evidence |
|---|---|---|---|
| 1 | camelCase inner names | one word, lowercase | `resolvePath` [config.ts:60](../../apps/loop/src/config.ts#L60), `resolveConfig` [:119](../../apps/loop/src/config.ts#L119), `loadConfig` [:150](../../apps/loop/src/config.ts#L150), `workflowsCopy` [plan.ts:170](../../apps/loop/src/install/plan.ts#L170) |
| 2 | `w` for the index, in nine signatures | never invent abbreviations | [docs/search.ts:13](../../apps/loop/src/tools/docs/search.ts#L13), [docs/show.ts:29](../../apps/loop/src/tools/docs/show.ts#L29), [okf/search.ts:24](../../apps/loop/src/tools/okf/search.ts#L24), [okf/show.ts:23](../../apps/loop/src/tools/okf/show.ts#L23) |
| 3 | Nouns and aliases for predicates | name what | `dir` [next.ts:50](../../apps/loop/src/tools/docs/next.ts#L50), `antigravity` [detect.ts:29](../../apps/loop/src/install/detect.ts#L29), `has` wrapping `existsSync` [:12](../../apps/loop/src/install/detect.ts#L12) |
| 4 | `record` names five things | one concept, one term | the guard [datafile.ts:15](../../apps/loop/src/core/datafile.ts#L15); a predicate [docs/show.ts:7](../../apps/loop/src/tools/docs/show.ts#L7); the link resolver [okf/idx.ts:36](../../apps/loop/src/tools/okf/idx.ts#L36); a width [config.ts:9](../../apps/loop/src/config.ts#L9); a local [:110](../../apps/loop/src/config.ts#L110). 04 named three |
| 5 | `read` names three functions; `path` is a function and a tool | same | [datafile.ts:27](../../apps/loop/src/core/datafile.ts#L27), [edit.ts:10](../../apps/loop/src/install/edit.ts#L10), [sources.ts:26](../../apps/loop/src/install/sources.ts#L26); [sources.ts:23](../../apps/loop/src/install/sources.ts#L23), [docs/path.ts:12](../../apps/loop/src/tools/docs/path.ts#L12) |
| 6 | `walk` ×5, `find` ×4, `stamp` ×3, `state` as function and field | same | a fingerprint in both `idx.ts`, a verb at [sync.ts:82](../../apps/loop/src/dx/sync.ts#L82); [edit.ts:39](../../apps/loop/src/install/edit.ts#L39) |
| 7 | One type name, different shapes | nameit | `Kind` [kind.ts:1](../../apps/loop/src/tools/loop/kind.ts#L1) and [plan.ts:12](../../apps/loop/src/install/plan.ts#L12); `Mark` [report.ts:6](../../apps/loop/src/install/report.ts#L6) and [sync.ts:25](../../apps/loop/src/dx/sync.ts#L25); `Hit`, `Index`, `Entry` |
| 8 | One type name, same shape | DRY | `Spot` [detect.ts:6](../../apps/loop/src/install/detect.ts#L6) and [plan.ts:23](../../apps/loop/src/install/plan.ts#L23); `Raw` [config.ts:43](../../apps/loop/src/config.ts#L43) and `Table` [sources.ts:14](../../apps/loop/src/install/sources.ts#L14) |
| 9 | The render environment has three names | one concept, one term | `nunjucks` [main.ts:22](../../apps/loop/src/main.ts#L22), `njk` [:64](../../apps/loop/src/main.ts#L64), `env` [prompts.ts:10](../../apps/loop/src/core/prompts.ts#L10) |
| 10 | Names that mislead | tell the truth | `links()` returns the broken ones [sync.ts:239](../../apps/loop/src/dx/sync.ts#L239); `promotion()` returns a drift [:206](../../apps/loop/src/dx/sync.ts#L206); `name(at)` returns a `Leap` [entries.ts:56](../../apps/loop/src/tools/loop/entries.ts#L56); `RankedDoc.path` holds id tokens [ranker.ts:50](../../apps/loop/src/core/ranker.ts#L50); `Seed.text` is bytes [sync.ts:98](../../apps/loop/src/dx/sync.ts#L98) |
| 11 | A type named `Record` beside the built-in | nameit | [docs/idx.ts:19](../../apps/loop/src/tools/docs/idx.ts#L19) |
| 12 | A binding shadows its own import | — | `spot` [run.ts:41](../../apps/loop/src/install/run.ts#L41); `path` [plan.ts:58](../../apps/loop/src/install/plan.ts#L58), [:175](../../apps/loop/src/install/plan.ts#L175); `idx` [okf/idx.ts:170](../../apps/loop/src/tools/okf/idx.ts#L170); `audit` [sync.ts:226](../../apps/loop/src/dx/sync.ts#L226) |

### Types

| # | Violation | Rule | Evidence |
|---|---|---|---|
| 13 | Inline object type in a signature | no inline types | `markdown.meta`'s return [markdown.ts:23](../../apps/loop/src/core/markdown.ts#L23); keys at [kind.ts:3](../../apps/loop/src/tools/loop/kind.ts#L3) and [loops.ts:14](../../apps/loop/src/tools/loop/loops.ts#L14). One `Meta` interface covers all three |
| 14 | Inline type in a cast | no inline types | [next.ts:108](../../apps/loop/src/tools/docs/next.ts#L108) |
| 15 | A cast where a guard narrows | [03](03-audit-fix-changelog.md) | [docs/show.ts:7](../../apps/loop/src/tools/docs/show.ts#L7), [edit.ts:36](../../apps/loop/src/install/edit.ts#L36) |
| 16 | A type with no consumer | YAGNI | `Matches` [schemas.ts:59](../../apps/loop/src/tools/loop/schemas.ts#L59) |
| 17 | A union declared twice | single source of truth | `Kind` and `z.enum(['agent', 'inline'])` [schemas.ts:54](../../apps/loop/src/tools/loop/schemas.ts#L54) |
| 18 | A method without a modifier | explicit modifiers | [renderer.ts:8](../../apps/loop/src/core/renderer.ts#L8) |
| 24 | The `limit` description carries doubled spaces, in agent-facing text | — | [okf/search.ts:82](../../apps/loop/src/tools/okf/search.ts#L82). From 04's opportunities |

### Rulings applied in one place

| # | Violation | Ruling | Evidence |
|---|---|---|---|
| 19 | An eighth hand-rolled object guard | [03](03-audit-fix-changelog.md): every copy retrofitted | [edit.ts:29](../../apps/loop/src/install/edit.ts#L29) |
| 20 | Direct function exports in 19 files | [04](04-opportunities-changelog.md): one namespace per module | 14 in [dx/sync.ts](../../apps/loop/src/dx/sync.ts), 6 each in `edit.ts` and `sources.ts`. Importers take bare names at [plan.ts:6-10](../../apps/loop/src/install/plan.ts#L6) and [run.ts:7](../../apps/loop/src/install/run.ts#L7). Scope is undecided 2 |
| 21 | Dead fallbacks. `noUncheckedIndexedAccess` is off | [03](03-audit-fix-changelog.md): the guard and its comment were deleted with nothing replacing them | `?? 0` ×7 [leap.ts:158-173](../../apps/loop/src/tools/loop/leap.ts#L158); `?? ''` and an `undefined` branch [markdown.ts:30](../../apps/loop/src/core/markdown.ts#L30), [:48](../../apps/loop/src/core/markdown.ts#L48), [:60](../../apps/loop/src/core/markdown.ts#L60); `direct[0] ??` [plan.ts:58](../../apps/loop/src/install/plan.ts#L58); `?? 'agent'` [loops.ts:53](../../apps/loop/src/tools/loop/loops.ts#L53) |
| 23 | An unused parameter | dead code | `whole(w, entry)` [docs/show.ts:29](../../apps/loop/src/tools/docs/show.ts#L29) |

## Duplicates and dead code

| # | Finding | Copies | Fix |
|---|---|---|---|
| A | The config file has no single owner. Its location is declared twice, its TOML is parsed in four places, and the installer reads `.toml` where the record pairs `.toml` over `.yaml` | [config.ts:125](../../apps/loop/src/config.ts#L125); [sources.ts:23](../../apps/loop/src/install/sources.ts#L23), [:29](../../apps/loop/src/install/sources.ts#L29), [:60](../../apps/loop/src/install/sources.ts#L60), [:73](../../apps/loop/src/install/sources.ts#L73) | The installer reads through `config` |
| B | `sources.read` drops a bad value without a warning. The record says a bad value warns, naming file and key | [sources.ts:29-36](../../apps/loop/src/install/sources.ts#L29) | Falls out of A |
| C | Recursive directory walk, with the POSIX join written three times | [prompts.ts:18](../../apps/loop/src/core/prompts.ts#L18), [plan.ts:144](../../apps/loop/src/install/plan.ts#L144), [sync.ts:56](../../apps/loop/src/dx/sync.ts#L56) | One `tree(dir)` in core |
| D | Tree diff, in two vocabularies: changed/added/gone and stale/missing | [sync.ts:206](../../apps/loop/src/dx/sync.ts#L206), [:225](../../apps/loop/src/dx/sync.ts#L225), [:249](../../apps/loop/src/dx/sync.ts#L249) | One `drift(want, have)` |
| E | State fold: all same, else any conflict, else new | [plan.ts:115-124](../../apps/loop/src/install/plan.ts#L115), [:176-181](../../apps/loop/src/install/plan.ts#L176) | One fold |
| F | Write with backup and mkdir. `put` exists; three others bypass it | [edit.ts:51](../../apps/loop/src/install/edit.ts#L51), [:68](../../apps/loop/src/install/edit.ts#L68), [sources.ts:84](../../apps/loop/src/install/sources.ts#L84), [sync.ts:90](../../apps/loop/src/dx/sync.ts#L90) | Call `put` |
| G | docs and okf carry near-verbatim blocks: `clip`, `cover`, `find`, the section-miss reply, `sections`, the one-of-N refine | [docs/search.ts:11-65](../../apps/loop/src/tools/docs/search.ts#L11), [okf/search.ts:12-69](../../apps/loop/src/tools/okf/search.ts#L12), [docs/show.ts:55-73](../../apps/loop/src/tools/docs/show.ts#L55), [okf/show.ts:64-81](../../apps/loop/src/tools/okf/show.ts#L64) | At 04's boundary. `label`, repeated inside okf alone ([search.ts:14](../../apps/loop/src/tools/okf/search.ts#L14), [show.ts:7](../../apps/loop/src/tools/okf/show.ts#L7)), is inside it |
| H | Cache by mtime stamp | [docs/idx.ts:117-156](../../apps/loop/src/tools/docs/idx.ts#L117), [okf/idx.ts:116-167](../../apps/loop/src/tools/okf/idx.ts#L116) | At 04's boundary |
| I | The claim shape is stated twice, and one alternative is dead: `[0-9]{8}-\d+` is already matched by `\d+(?:-\d+)?` | [docs/idx.ts:37](../../apps/loop/src/tools/docs/idx.ts#L37), [okf/idx.ts:44](../../apps/loop/src/tools/okf/idx.ts#L44) | Export one pattern |
| J | Ascending comparator | [ranker.ts:90](../../apps/loop/src/core/ranker.ts#L90), [docs/idx.ts:90](../../apps/loop/src/tools/docs/idx.ts#L90), [docs/search.ts:51](../../apps/loop/src/tools/docs/search.ts#L51), [okf/search.ts:55](../../apps/loop/src/tools/okf/search.ts#L55) | `localeCompare` |
| K | `ranker.rank` counts every term in every field twice | [ranker.ts:64](../../apps/loop/src/core/ranker.ts#L64), [:79](../../apps/loop/src/core/ranker.ts#L79) | Count once |
| L | Three parallel maps keyed by id, then lookups that cannot miss | [loops.ts:41-53](../../apps/loop/src/tools/loop/loops.ts#L41) | One map by id |
| M | `render` and `agent` take an environment built from the same `dirs` on the line before, four times | [main.ts:22](../../apps/loop/src/main.ts#L22), [run.ts:99](../../apps/loop/src/install/run.ts#L99), [sync.ts:111](../../apps/loop/src/dx/sync.ts#L111), [:130](../../apps/loop/src/dx/sync.ts#L130) | `render(dirs)` builds its own |
| N | `BUNDLE` is a prompts fact living in `tools/loop/entries.ts`; `install` and `dx` import it sideways | [entries.ts:8](../../apps/loop/src/tools/loop/entries.ts#L8) | `prompts.BUNDLE` |
| O | `table` helper | [config.ts:49](../../apps/loop/src/config.ts#L49), [sources.ts:20](../../apps/loop/src/install/sources.ts#L20) | One copy |
| P | `record()` reloads the config per link | [okf/idx.ts:36](../../apps/loop/src/tools/okf/idx.ts#L36) | Hoist into `build` |
| Q | `panel` reads two parallel arrays by index | [report.ts:41](../../apps/loop/src/install/report.ts#L41), [:52](../../apps/loop/src/install/report.ts#L52), [:71](../../apps/loop/src/install/report.ts#L71) | Zip once |
| R | `scan(dirs = roots())` has no caller that uses the default | [entries.ts:123](../../apps/loop/src/tools/loop/entries.ts#L123) | Drop the default |
| S | One `[leap]` warning bypasses the `tagged` factory | [leap.ts:235](../../apps/loop/src/tools/loop/leap.ts#L235) | Use `tagged` |
| T | `stat` is a try/catch wrapper around the probe `discover` makes with `throwIfNoEntry: false` | [entries.ts:27-33](../../apps/loop/src/tools/loop/entries.ts#L27), [config.ts:54](../../apps/loop/src/config.ts#L54) | Inline the option, delete `stat` |
| U | The project is discovered twice per connection: `locate` walks to it, then `config.resolve({ cwd: dirname(found) })` walks the same path | [main.ts:56](../../apps/loop/src/main.ts#L56), [:61](../../apps/loop/src/main.ts#L61) | Hand the found root to `config.resolve` |

## Behavior changes inside the fixes

- **T** is not a pure substitution. The try/catch swallows every error; `throwIfNoEntry: false` swallows only a missing path. A root the process cannot read would start failing at `roots()`.
- **U** changes what `config.resolve` accepts. No tool output changes.
- **K** changes no score, provided query terms are deduplicated. Whether a repeated query term should weigh twice today is a question for the ranker's owner; [ranker.ts:56](../../apps/loop/src/core/ranker.ts#L56) keeps duplicates and the frequency loop at [:63](../../apps/loop/src/core/ranker.ts#L63) does not.
- **I** removes a regular expression alternative. Recognition is unchanged.

## 04's opportunities, accounted

| 04 | Here |
|---|---|
| The per-tool copies | G, H |
| `record` names three things | 4 |
| `entries.ts` keeps a never-throwing `stat` | T |
| `main.ts` resolves the project twice | U |
| Direct function exports remain | 20, and undecided 2 |
| No lint rule guards the layering | Open. Rows 12 and 23 are also lint-shaped. No `no-shadow` rule is set in `.oxlintrc.json` |
| okf's limit description typo | 24 |

## Not findings

- `Mark` carries `source_hash` and `hash`. [Dev sync](../../.okfs/domains/install-experience/dev-sync.md) rules both by design. They are equal in all 170 manifest entries today.
- The comment at [plan.ts:81](../../apps/loop/src/install/plan.ts#L81) is mandated by [ADR-261219-02](../261219-02-claude-skills-served/index.md).

## Not verified

- Row 22, withdrawn from the tables: `.optional()` after `.default(5)`, then `?? 5` at [docs/search.ts:76-87](../../apps/loop/src/tools/docs/search.ts#L76) and [okf/search.ts:80-91](../../apps/loop/src/tools/okf/search.ts#L80). Whether the `?? 5` is dead depends on whether the tool callback receives zod's input type or its output type. That was not established.
- The okf specs do not run, per [04](04-opportunities-changelog.md). Rows G, H, I, J, K and P have no test behind them on the okf side.
- No commit history was consulted. Every row rests on the working tree.

## Opportunities

The rows above count symptoms per file. Six constructs absorb seventeen of them.

| Construct | Rows absorbed | Owner |
|---|---|---|
| One namespace per module, package-wide | 20, 12, and the collision half of 5 and 6. `edit.read`, `sources.read` and `sources.path` stop colliding without a rename; the shadowing at [plan.ts:6-10](../../apps/loop/src/install/plan.ts#L6) and [run.ts:7](../../apps/loop/src/install/run.ts#L7) goes with the bare imports | every module |
| One reader for the config file | A, B, O, and the alias half of 8. `table`, `Table` and the silent-drop policy disappear when `sources.ts` reads through `config` | `config.ts` |
| One `page(file, root)` | New. Both indexes derive the same fields from a markdown file: the id, the `# title` fallback, keys, body, sections, refs ([docs/idx.ts:41-56](../../apps/loop/src/tools/docs/idx.ts#L41), [okf/idx.ts:72-92](../../apps/loop/src/tools/okf/idx.ts#L72)). It reads a file; it does not model `Record`, `Document` or `Page`, so it sits below 04's boundary | core |
| `tree(dir)` and `drift(want, have)` | C, D, and the three POSIX joins | core; `dx` and `install` consume |
| `put` as the only writer | F | `install` |
| `prompts.render(dirs)` building its own environment | M, most of 9, and N once `BUNDLE` moves into `prompts` | core |

Two rows stand alone: L and I.

One pass deletes what the types already guarantee: 21, 23, 16, R.

| Not an opportunity | Ground |
|---|---|
| A generic resolver for `cmds` and `probes` | [03](03-audit-fix-changelog.md) split them; they differ in what a root must hold |
| A layer over `Record`, `Document` and `Page` | [04](04-opportunities-changelog.md) ruled the boundary; G and H stay |
| A harness roster table | Six places enumerate the roster (`Client`, `Harness`, `HARNESS`, `TITLE`, `KEYS`, `VALUES`); no fifth harness is requested |

Proposed: the namespace change first. It removes rows instead of fixing them, and undecided 2 sets its size.

## Order

1. Undecided 2, then row 20 with 12, 5 and 6.
2. T, U and 24: five files, no decision needed.
3. The config reader (A, B, O, 8), `tree` and `drift` (C, D), `put` (F): no ruling required.
4. `page(file, root)` and `render(dirs)`: no ruling required; the okf side has no spec behind it.
5. The dead-code pass.
6. G and H, after undecided 3.

## References

- [02 — skills audit](02-skills-audit.md): the docblock ruling and the inline-type class.
- [03 — audit fix changelog](03-audit-fix-changelog.md): the guard ruling, the dead-fallback ruling.
- [04 — opportunities changelog](04-opportunities-changelog.md): the namespace ruling, the docs/okf boundary, the opportunities accounted above.
- [ADR-261217-05 — saner configs](../261217-05-saner-configs/index.md): the warn policy and the format pairing behind A and B.
- [ADR-261219-02 — claude skills served](../261219-02-claude-skills-served/index.md): the mandated comment.
- [ADR-261215-02 — cmds-tools-dir](../261215-02-cmds-tools-dir/index.md): never-drop, untouched by this audit.
- OKF: [configuration](../../.okfs/domains/configuration.md), [dev sync](../../.okfs/domains/install-experience/dev-sync.md).
