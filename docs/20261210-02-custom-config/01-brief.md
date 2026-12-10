---
title: Custom Config
description: Repository-independent configuration for the workflow engine
---

# Pitch: Repository-Independent Configuration for the Workflow Engine

## Problem

`@quantm.io/loop` ships workflows that hardcode the aide repo's layout. Records are read from `adrs/src`, the knowledge bundle from `adrs/wiki`, and page ids carry a `wiki/` prefix that no OKF rule requires. In this repo the same engine faces `docs/` for records and `.okfs/` for the published bundle, and it cannot serve either correctly: `idx.ts` walks up to the first `adrs/wiki` and `next.ts` resolves `folder` against cwd.

The claim scheme is equally fixed. `next()` returns a bare integer and its description tells the agent to left-pad. With several agents requesting records concurrently, every agent formats its own name from memory of a convention, and a repo cannot adopt calendar naming without editing the tool. Measured today: 49 `adrs/` references and 28 `wiki/` references across 22 templates.

The engine must adapt to any repository by configuration, and enrich any workflow without source edits.

## Appetite

Small. One config module, one config file, two tool touch points, and one variable-substitution pass over templates. No new workflow catalog, no migration of existing records.

## Solution

### Configuration Source

`config.toml` lives in the agent directory and resolves exactly like templates: the nearest ancestor of cwd containing `.agents/quantm/`, then `~/.agents/quantm/`. The project file deep-merges over the user file; per key, the project wins. Relative paths resolve against the project root (the parent of `.agents`) or `$HOME` for the user file.

```toml
[okf]
path = ".okfs"

[adrs]
path = "docs"

[adrs.claim]
source = "filesystem"

[adrs.claim.filesystem.padding]
strategy = "calendar"
record = 2
doc = 2
```

Defaults reproduce today's aide behavior: `[adrs] path = "adrs/src"`, `[okf] path` from the existing walk-up to `adrs/wiki`, `source = "filesystem"`, `strategy = "serial"`, `record = 5`, `doc = 2`.

### Two Roots, Two Bundles

`[adrs] path` is the records root: the parent of claim-named folders and documents. `[okf] path` is the OKF bundle root.

OKF defines a concept id as the file path within the bundle minus `.md`. Nothing else. An aide bundle rooted at `adrs` yields `wiki/domains/auth`; this repo rooted at `.okfs` yields `domains/auth`. The same rule covers both, and `wiki/` becomes what it is: a subdirectory of one bundle, not a format requirement.

### Claim Naming

```ts
next({ record?: string, name: string }) -> { name: string }
```

The server returns the finished name: `00003-auth-redesign` for a serial record, `20261210-03-auth-redesign` for a calendar record, `02-rollout-notes` for a document inside a record. The agent applies no formatting.

One owner for the name. The server holds the config, the clock, and the atomic `wx` claim, so it also holds the date bucket and the widths. Splitting that between agent and server produces disagreement the moment a request straddles midnight, or the moment a repo changes `record`.

Allocation stays atomic across processes. Serial scans integers, calendar scans `<yyyymmdd>-<seq>` for the server's local date and takes the next sequence of that day.

### Workflow Adaptation

Resolved roots render into the nunjucks context `leap` already builds. Template literals become variables: `adrs/src` → `{{ adrs }}`, `adrs/wiki/**` → `{{ okf }}/**`, `adrs/index.md` → `{{ okf }}/index.md`. The aide repo renders `adrs/src` and `adrs`; this repo renders `docs` and `.okfs`.

### Error Policy

Configuration never prevents startup. Malformed TOML, unknown keys, unknown `strategy` or `source`, or non-positive widths produce a stderr warning and fall back per field to the default. Warnings go to stderr because stdout carries the MCP protocol. A server that cannot start fails loudly; a config it cannot fully understand does not.

## Rabbit Holes

- TOML parser selection. Position: `smol-toml`, spec-complete and dependency-free; resolved from the registry at install.
- Fail-fast on bad config. Rejected: an agent-facing server that dies on one typo is worse than one that runs with defaults and says so.
- Whether `next` returns padded strings or components. Settled: the finished name. Returning `{ claim, bucket, padding }` moves formatting back to the agent, which is the wrong split.
- Midnight skew between caller-formatted dates and server-assigned buckets. Avoided by construction: the bucket is assigned with the sequence.
- Migrating existing records to dash names. Not now. `serial` with `record = 5` reproduces `00001-folder` exactly.
- Keeping `wiki/` nesting for compatibility. Rejected: `wiki` is a legacy folder name, not part of OKF. Nesting exists only to preserve a prefix with no spec standing.
- Remote claim allocation. The `source` key reserves the table shape; only `filesystem` is implemented and any other value warns and falls back.

## No-Gos

- No plugin system or config keys beyond the tables above.
- No remote allocator or network claim source.
- No migration of existing record or document names.
- No change to `leap`/`loops` addressing rules; only the roots they read.
- No README rewrite in this batch.
- No new workflows and no changes to the `lab` or `okf` charters beyond path variables.

# Findings

- `src/tools/okf/next.ts` returns `String(n)`; `NEXT_OUTPUT_SCHEMA` says the caller must left-pad. `disk()` parses with `parseInt`, so a dash-named record never contributes to the next number.
- `src/tools/okf/idx.ts` `find()` walks up for `adrs/wiki` and returns `adrs`; `build()` then assumes `<root>/wiki`, `<root>/index.md`, `<root>/curator.md`.
- The repo already demonstrates calendar naming: `docs/20261210-01-control-grammer/01-spec.md` is `record = 2`, `doc = 2`.
- `roots()` in `src/tools/loop/addresses.ts` already implements project-then-home-then-bundled precedence for templates; config discovery copies it.
- Templates carry 49 `adrs/` and 28 `wiki/` literals across 22 files; the okf workflow prose instructs callers to pass `adrs/src` as `folder`.
- OKF v0.3: `type` is the only required frontmatter field; consumers must tolerate unknown keys, unknown types, and broken links; `index.md` carries frontmatter only at the bundle root; `log.md` carries none.

# Recommendations

- Write `src/config.ts` first as a pure `resolveConfig({ cwd, home })` with tests for merge precedence, per-field fallback, malformed TOML, and path resolution; `loadConfig()` caches it at startup.
- Keep defaults byte-identical to today's aide behavior so the change is invisible without a config file.
- Land the tool changes (`idx`, `next`) and the template variable pass as separate commits; verify each by driving the built server over stdio in a temp repo with both strategies.
- Commit `.agents/quantm/config.toml` in this repo to pin `docs` and `.okfs`, so the engine's own configuration is its first example.
- Treat the config as a draft: the tables above are the initial grammar, and new keys arrive only when a repo needs them.
