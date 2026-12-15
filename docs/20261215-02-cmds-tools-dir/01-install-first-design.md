---
title: '`_cmds` and installed workflows'
description: 'Workflows resolve from installed homes only; the package becomes a seed; _cmds gives tools and tables an owned, editable home'
---

# `_cmds` and installed workflows

Workflows resolve from two roots only: `{project}/.agents/quantm/workflows` and `~/.agents/quantm/workflows`, project winning. The shipped package is the install source, never a runtime root. `--install {harness}` materializes the seed: it renders config-resolvable content to final state (pages, `cmds.toml`, `probes.yaml`), copies `_cmds/` raw with exec bits, and bakes `{tool.py}` tokens into sibling absolute paths. Commands, probes, and tools gain an owned home consumers edit directly; the refine skill leaves the bundled package as an editable artifact. A marketplace of workflows arrived as feedback and stays out of scope; install-as-delivery is the substrate it would produce into.

## The state before

- The server registers four tools (`leap`, `loops`, `okfs`, `docs`) plus a skills extension.
- Step commands live in `cmds.toml` beside the charter (`lean/code`); `core/eval` carries its own measurement table; `lean/code` seeds `probes.yaml`.
- Resolution walks `project ?? machine ?? bundled`. The bundled root is `node_modules/@quantm.io/loop/dist/prompts`, reached through `npx -y`: shipped pages serve flights with zero install.
- `--install` writes harness config, skills, and agent files. Workflows never materialize.
- Workflow tools have no home: `okf/distill/steps/lint.njk` points at `{{ adrs }}/tools/lint_mechanical.py`, provided by no tree in this work.

## Problems

### Tools have no home

A workflow that needs a real script (a linter, a session exporter, a jq wrapper) points out-of-band or the flight improvises. The src-path diagnosis named the family: paths promised, never materialized.

### The bundled runtime home is hostile

Pages served from an npm cache mean absolute paths into hashed directories, a tree harness sandboxes do not trust, and no dependable permission story. This design removes the exposure instead of arguing it: bundled paths are never resolved at runtime, only read by the installer.

### A dedicated tools surface multiplies exposure

The worker holds nothing it was not handed at the moment of work. Usage text lives on the page; the weapon never duplicates it. A new leap form, a template variable, or a weapon line is a second thing for the worker to carry and the schema to teach.

### Data surfaces fail by fall-through

A malformed table does not vanish: the resolver continues to the next root, and the bundle ships `core/eval/cmds.toml`, so a broken project table silently serves shipped commands. The warning lands on server stderr; the worker never sees it. A broken `.toml` also blocks its `.yaml` sibling, because the reader returns before trying the next extension.

### Shipped content is release-gated

The refine skill lives inside the bundled package (`prompts/skills/qtm/references/refine.md`), unreachable for consumer edit. Customization means a package fork; an update means a package version. Commands and probes carry the same property one level down: they ship, nothing materializes them for editing.

## The design

Boundary: workflow lookup resolves from installed roots only. Before `--install`, `loops` returns nothing and `leap` answers `not_found` for every workflow; install is the bootstrap step, taught where the worker first looks. This is a breaking change: flights that run bundle-served pages today require one install first.

### Seed and install

`BUNDLE` becomes the install source and leaves the runtime walk. Two environments result: workflow lookup roots exclude `BUNDLE`, while the installer keeps its bundle-rooted render environment (skills already render from it). Scope machinery is unchanged: global default, `--project` for project-local.

### Three content classes

- Rendered: pages consuming only config-resolvable context, command tables, and probes render through the existing pipeline into final text. `paths(config)` resolves at install because install already resolves and writes configuration.
- Templates: pages consuming flight-time `params` stay templates. The proof case is `core/workflow`: refine is chosen per flight (`params: { kind: 'refine' }`, branched in `charter.njk`), so its final state does not exist at install. The page's own variable list classifies it.
- Raw: `_cmds/` copies as bytes with exec bits set. It is code, not prompt content, and the text-only write path (`edit.ts` `put()`: UTF-8 writes, string-compare state) would corrupt it.

### Tokens bake at install

```toml
# seed: workflows/okf/distill/cmds.toml
[lint]
run = "python3 {lint_mechanical.py} --json"
```

```toml
# installed: ~/.agents/quantm/workflows/okf/distill/cmds.toml
[lint]
run = "python3 /Users/you/.agents/quantm/workflows/okf/distill/_cmds/lint_mechanical.py --json"
```

`_cmds/lint_mechanical.py` lands beside the table in the same pass. An unmatched token fails the install loudly; no brace literal reaches a flight. Seeds keep tokens and stay portable and re-sharable; rendered artifacts carry absolute paths. The runtime cmds resolver stays a formatter of what the installed table says: no runtime substitution, no passthrough, no brace grammar.

Choice: bake at install, not resolve at leap. Trade-off: table and `_cmds` share one root by construction, and after a repo moves, re-install refreshes baked paths.

### The pair installs together

A table and the `_cmds` directory it references land in the same root, same workflow folder, one pass: consistent by construction. Hand-authored overrides can still split a pair; that is the override author's doing, the same responsibility first-root-wins assigns on every surface.

### A manifest makes updates honest

Proposed: each installed file records its source hash and package version. Conflict states become three: unchanged, package-moved, user-edited. Upgrades then distinguish seed drift from consumer edits instead of demanding wholesale `--force`, which is the property that makes consumer updates easy and, later, a marketplace's update-without-clobber possible. Unvalidated: multi-version upgrade sequences; the behavior needs one deliberate run before it ships.

### Refine installs as an editable artifact

The skills tree installs today and wins over the bundle by first-root-wins (`record()` walks all roots). No new mechanism is needed; the move needs naming: `qtm/references/refine.md` and its siblings become consumer-editable artifacts instead of files inside the package.

## Merits

- Durable, owned placement: nothing resolves through an npm cache, and consumers edit installed copies, never the package.
- Failure moves to build time and gets loud: a dangling token, a missing tool, or a malformed table fails install with a name and a path.
- One exposure function survives: commands and tools ride the same call, the same schema, the same teaching; the resolver never grows a second job.
- Consistency by construction: table and tools install as one pair, and the root ambiguity never reaches the worker.
- Content-agnostic mechanism, named first citizen: `_cmds` holds whatever a workflow needs, and refine proves the delivery path end to end.

## Alternatives

- Runtime substitution in the cmds resolver: silent passthrough on unknown tokens, a brace grammar implicit in string values, a resolver with two jobs, and a table/tools pairing left to root-walk luck. Baking answers all four with one move.
- A `{{ tools }}` variable at render: the objection is not the src-path family (that defect was the unmaterialized tree, which this design materializes); it is that page authors would own filename resolution, with typos failing silently at flight time. Baking validates at build time.
- Bundle as a live runtime root: keeps the npm-cache exposure and opens a mixed-generation window across bundle and install. Seed-only dissolves both.
- Merging `_cmds` across roots: relocates partial override rather than avoiding it. The sibling invariant makes it moot.

## Residual risks

- Trust expands with install; placement is not approval. Executing installed scripts stays per-harness permission, and exec bits mean nothing on Windows, where executability follows extension.
- Install requires a harness, so "can fly" must imply "has a harness". Accepted.
- The render/template rule needs maintenance: a page that starts consuming `params` must reclassify as a template. The variable list is the rule; nothing mechanical enforces it yet.
- Fall-through narrows but survives: two roots, so a malformed project table falls to machine, never to shipped commands. Still silent, still stderr-only.
- Hand-authored overrides can split a table/tools pair. Owned by the override author, same convention as every surface.

## Settled

- Workflow lookup is only `~/.agents/quantm/workflows` or `{project}/.agents/quantm/workflows`.
- Bundled workflows install via `--install {harness}`.
- Install renders final state and copies `_cmds`.
- `cmds.toml`, `probes.yaml`, and `_cmds` gain an owned home; refine stops living in bundled plugins.
- A marketplace of workflows is feedback for later; install-as-delivery is the start.
