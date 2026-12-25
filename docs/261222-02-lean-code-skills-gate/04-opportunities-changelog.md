# opportunities changelog

## Summary

The nine opportunities in [03](03-audit-fix-changelog.md#opportunities) are closed. Eight changed code; the first closed by a layering ruling and moved nothing.

The package has one BM25 ranker, one reference probe, one project-root discovery, and one `record`. Three behaviors changed: `docs.search({ path })` probes from the project root, a `filename` outside `_cmds/` warns, and a regular file at `.agents/quantm` is not a project.

`config`, `core/markdown`, and `core/prompts` now keep their functions private and expose one namespace each — `config.load()`, `markdown.meta()`, `prompts.render()`.

## What changed

| Opportunity ([03](03-audit-fix-changelog.md#opportunities)) | Change                                                                                                                                                                                 | Where                                                                                                                                                                                                                                               |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Entry points import `BUNDLE`, `roots`, `read`, `version`    | No code change. Each import follows the layering ruled under Decisions.                                                                                                                | —                                                                                                                                                                                                                                                   |
| Two BM25 rankers                                            | `tools/okf/ranker.ts` deleted. okf ranks through `ranker`.                                                                                                                             | [okf/search.ts:6](../../apps/loop/src/tools/okf/search.ts#L6)                                                                                                                                                                                       |
| `idx`, `search`, `show` copy-adapted; `exists` diverged     | One probe, `config.exists(path)`, resolves from the project root; `docs` resolved from the cwd. One predicate, `markdown.covers(ref, path)`, beside the `refs` that produce its input. | [config.ts:169](../../apps/loop/src/config.ts#L169), [markdown.ts:94](../../apps/loop/src/core/markdown.ts#L94), [docs/search.ts:57](../../apps/loop/src/tools/docs/search.ts#L57), [okf/search.ts:61](../../apps/loop/src/tools/okf/search.ts#L61) |
| Project-root discovery exists twice                         | One walk, `config.discover(cwd)`: the directory carrying `.agents/quantm`, or `undefined`. `resolveConfig` keeps the cwd fallback; `entries.locate` walks its candidates over it.      | [config.ts:52](../../apps/loop/src/config.ts#L52), [entries.ts:36](../../apps/loop/src/tools/loop/entries.ts#L36)                                                                                                                                   |
| The spec pre-parses with `LEAP_SCHEMA`                      | One test hands a stray-key input straight to the callback. A parse inside the tool would throw.                                                                                        | [leap.spec.ts:112](../../apps/loop/src/tools/loop/leap.spec.ts#L112)                                                                                                                                                                                |
| An inline `{ dirs: string[] }` parameter type               | `loops` takes `Pick<Space, 'dirs'>`.                                                                                                                                                   | [loops.ts:28](../../apps/loop/src/tools/loop/loops.ts#L28)                                                                                                                                                                                          |
| A `.ts` extension on a relative import                      | Removed with the file that carried it.                                                                                                                                                 | —                                                                                                                                                                                                                                                   |
| `filename` joins into `_cmds/` unchecked                    | A joined path outside `<dir>/_cmds/` warns `escapes _cmds`. The line still returns.                                                                                                    | [leap.ts:92](../../apps/loop/src/tools/loop/leap.ts#L92)                                                                                                                                                                                            |
| Two `record` exports in core                                | The skill builder is `prompts.render`. `record` is the table guard only.                                                                                                               | [prompts.ts:10](../../apps/loop/src/core/prompts.ts#L10), [datafile.ts:15](../../apps/loop/src/core/datafile.ts#L15)                                                                                                                                |

### Names

| Before                                           | After                                                    |
| ------------------------------------------------ | -------------------------------------------------------- |
| `loadConfig()`, `resolveConfig()`, `paths()`     | `config.load()`, `config.resolve()`, `config.paths()`    |
| `meta()`, `split()`, `refs()`                    | `markdown.meta()`, `markdown.split()`, `markdown.refs()` |
| `env()`, `agent()`, the skill builder `record()` | `prompts.env()`, `prompts.agent()`, `prompts.render()`   |
| `Doc`, `Source`                                  | `RankedDoc`, `RankerSource`                              |
| `idx.exists`, `idx.covers`                       | `config.exists`, `markdown.covers`                       |

Types keep their direct exports: `Config`, `Facts`, `Section`, `Ref`, `Client`, `RankedDoc`, `RankerSource`.

## What it cost

- Every caller inside the package was updated. The package entry `dist/main.js` keeps its interface; code that deep-imports from `dist/` sees the new names.
- One more `[cmds]` stderr warning: `escapes _cmds`.
- `discover` stats the marker where the old walk tested existence — one call either way.
- The code diff: 22 files, 197 insertions, 243 deletions.

## Decisions

- Ruling: layering is `config → core → tools → [dx, install] → main`. `install` importing `tools` points downward. `dx/sync.ts` importing `install` is an import across one layer. No relocation for the first opportunity.
- Ruling: a module keeps its functions private and exposes one `export const <namespace> = { … }`; consumers write `import { <namespace> }`. Types are exported directly. `import * as` is not used.
- Ruling: a name is one lowercase word. The namespace supplies the context — `config.exists(path)`, not `exists(path)`.
- Choice: a `filename` outside `_cmds/` warns and keeps the line, per the never-drop rule in [ADR-261215-02](../261215-02-cmds-tools-dir/index.md). The check reads the joined path; it does not resolve symlinks.
- Boundary: the third opportunity stops at `exists` and `covers`. `clip`, the `search` and `show` schema wording, and the `show` ladder stay one copy per tool; merging them needs a layer over `Record | Document` and `Page`.
- Choice: `discover`, not `project` — `resolveConfig` holds a local `project` ([config.ts:126](../../apps/loop/src/config.ts#L126)). `AGENT` stays an exported constant, as `BUNDLE` is in `entries.ts`.
- `ranker` was already a namespace at core ([ranker.ts:93](../../apps/loop/src/core/ranker.ts#L93)); only the okf copy had to go.

## Risks

- `tools/okf/{show,search,okfs,log}.spec.ts` do not run: Jest ignores them ([jest.config.cts:19](../../apps/loop/jest.config.cts#L19)). They assert another repository's corpus. Not validated: an okf spec against this repository.
- Two knowledge pages are stale by name and need an okf compiler refresh: [sources/filesystem.md:95](../../.okfs/domains/knowledge-graphs/sources/filesystem.md#L95) cites the ranker's `Source`; [control-plane.md:73](../../.okfs/domains/control-plane.md#L73) still says a non-string probe is skipped.
- The code differs from the ruled layering at one edge: [config.ts:5](../../apps/loop/src/config.ts#L5) imports `core/datafile.js` for `read` and `record`.
- The [03 verification](03-audit-fix-changelog.md#verification) grep has one match, [core/prompts.spec.ts:5](../../apps/loop/src/core/prompts.spec.ts#L5), which imports `BUNDLE` upward from `tools/loop/entries.js`. Its "no matches" holds for non-spec source.

## Opportunities

Observed and not implemented:

- The per-tool copies named under Decisions, and okf's limit description typo ([okf/search.ts:82](../../apps/loop/src/tools/okf/search.ts#L82)).
- `record` still names three things: the guard, a local in `config.collect` that shadows it ([config.ts:110](../../apps/loop/src/config.ts#L110)), and okf's link-to-record resolver ([okf/idx.ts:36](../../apps/loop/src/tools/okf/idx.ts#L36)).
- `entries.ts` keeps a never-throwing `stat` ([entries.ts:27](../../apps/loop/src/tools/loop/entries.ts#L27)) beside `discover`'s `throwIfNoEntry: false`.
- `main.ts` resolves the project twice per connection: `locate` first, then `config.resolve` walks again ([main.ts:56](../../apps/loop/src/main.ts#L56)).
- Direct function exports remain in `core/datafile.ts`, `core/renderer.ts`, `tools/loop/entries.ts`, and `tools/loop/kind.ts`.
- No lint rule guards the layering — the risk 03 already recorded.

## Verification

- `pnpm exec nx test loop`: 20 suites, 201 tests, uncached. Four are new.
- `pnpm exec nx run-many -t build`: green. `tsc -p apps/loop/tsconfig.app.json --noEmit`: clean. `oxfmt --check` on the changed files: clean. `oxlint`: one error, the pre-existing `no-control-regex` at [report.spec.ts:12](../../apps/loop/src/install/report.spec.ts#L12).
- Each new test fails when its behavior is reverted: the escape warning removed, the probe back to cwd-relative, any entry at the marker, a parse restored inside the tool.
- The built server, started from the project root and from `apps/loop`, lists its tools and answers `loops`, `leap({ cmds })` with `{okf}` substituted, `docs`, and `okfs`. stderr stayed quiet in both runs. `config.exists` answered both branches from `apps/loop`.
- Not validated: a live `docs.search({ path })` cover. No record under `docs/` carries a reference the probe can cover, so the docs fix rests on its test.

## References

- [03 — audit fix changelog](03-audit-fix-changelog.md): the opportunities this change closes.
- [02 — skills audit](02-skills-audit.md): the `record` ruling and the inline-type class.
- [ADR-261215-02 — cmds-tools-dir](../261215-02-cmds-tools-dir/index.md): never-drop and `_cmds/`.
- [ADR-261217-05 — saner-configs](../261217-05-saner-configs/index.md): `.agents/quantm/` as the only discovery marker.
- [ADR-261210-03 — docs tool](../261210-03-docs-tool/index.md): one shared parse and rank path for both indexes.
- [ADR-261219-03 — install wizard](../261219-03-install-wizard/index.md): the server may start from any directory; never silent wrong-context.
