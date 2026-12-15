---
type: Domain
title: Configuration
description: how a repository adopts the workflow engine without editing it — one config file deciding where knowledge lives and how records are named
donts: Not about the authored workflows themselves, not about the runtime that loads and flies them, not about the installer that materializes the configuration.
timestamp: 2026-12-15
---

# Configuration

> how a repository adopts the workflow engine without editing it — one config file deciding where knowledge lives and how records are named

## Problem

The engine shipped fitted to one repository. Its records root, its bundle root, and its page-id shape were hardcoded: records read from one directory, the knowledge bundle from another, every page id carrying a `wiki/` prefix no OKF rule requires. The same engine facing a different repository could not serve it, and no repository could adopt a different layout without editing the tool. The claim scheme was equally fixed: the claim tool returned a bare integer and told the caller to left-pad it, so with several agents claiming records concurrently, every agent formatted its own name from memory of a convention, and calendar naming was out of reach. The problem this domain solves: the engine must adapt to any repository by configuration — one file resolving the records root, the bundle root, and the claim grammar — and enrich any workflow without source edits.

## Architecture

### The Config File

`config.toml` lives in the agent directory: `<project root>/.agents/quantm/config.toml`, or `~/.agents/quantm/config.toml` for the user. Discovery starts at the working directory and walks up to the nearest ancestor containing `.agents/quantm/`; that ancestor is the project root, and with no ancestor the working directory is it. No project file means the user file alone; no file at all means the defaults.

The user file is read first and the project file merges over it, so per key the project wins and a user-only value survives. Paths resolve per file before the merge — a relative path in the project file resolves against the project root, one in the user file against `$HOME`, a leading `~` expands, an absolute path stays.

### Two Roots

`adrs.path` is the records root: the parent of claim-named records and documents. `okf.path` is the OKF bundle root. A concept id is the file path within the bundle minus `.md`, nothing else — the same rule covers any bundle, and `wiki/` becomes what it is: a subdirectory of one bundle, not a format requirement. `index.md` and `log.md` are reserved at every level of the bundle; a page is a concept only when its frontmatter carries `type`; `curator.md` and `removed.md` remain data files at the bundle root. A root `index.md` may carry frontmatter and supplies the one-line summaries behind Spec pages. A link that stays inside the bundle is a page link; one that resolves outside into the records root becomes a cited record id.

### Claim Naming

`docs.next` takes `{ record?, name }` and returns `{ name }` — the finished name: `00003-auth-redesign` for a serial record, `20261210-03-auth-redesign` for a calendar record, `02-rollout-notes` for a document inside a record. The caller applies no formatting.

One owner for the name: the server holds the config, the clock, and the atomic claim, so it also holds the date bucket and the widths. Splitting that between agent and server produces disagreement the moment a request straddles midnight or a repository changes `record`.

Serial allocation scans the leading integer of every entry — legacy bare claim files count — and takes the next number. Calendar allocation scans `<yyyymmdd>-<seq>` entries for the server's local date and takes the next sequence of that day; a calendar-shaped name never counts as serial, and the bucket is assigned together with the sequence, so a straddled midnight cannot disagree by construction. Document allocation scans the leading integer inside the record and pads to the document width. Padding never truncates: a number wider than its width keeps all its digits.

The claim file is the atomic lock: allocation creates it exclusively and retries on a collision, giving up after a thousand tries — two processes can win the same number only if the filesystem breaks the exclusive create. Without `record` the claim lands at the records root; with `record`, inside that record. A missing record directory is a tool error; a `record` value carrying a separator or traversal is rejected, and names are lowercase slugs.

### Template Path Variables

Resolved roots render into the `leap` context as `{{ adrs }}` and `{{ okf }}`. Templates carry no literal records or bundle paths; the literal `adrs/` appears only in prose that names the ADR system, never as a path. The same templates render one repository's paths and this repository's `docs` and `.okfs` — the layout is configuration, not source.

### Error Policy

Configuration never prevents startup. A file that cannot be read or parsed warns once on stderr and is ignored; an invalid value warns, naming the file and key, and drops that field before the merge, so the other file or the default supplies it. Warnings go to stderr because stdout carries the protocol. The stance: an agent-facing server that dies on one typo is worse than one that runs with defaults and says so.

### Configuration Keys

| Key                                      | Default        | Governs                                   |
| ---------------------------------------- | -------------- | ----------------------------------------- |
| `okf.path`                               | `<root>/.okfs` | OKF bundle root                           |
| `adrs.path`                              | `<root>/docs`  | records root                              |
| `adrs.claim.source`                      | `filesystem`   | claim allocator; only `filesystem` exists |
| `adrs.claim.filesystem.padding.strategy` | `calendar`     | `serial` or `calendar`                    |
| `adrs.claim.filesystem.padding.record`   | `2`            | record-name width, 1 or more              |
| `adrs.claim.filesystem.padding.doc`      | `2`            | document-name width, 1 or more            |

The defaults are fitted to this repository — records in `docs`, the bundle in `.okfs`, calendar claims with two-digit record and document numbers — so this repository carries no config file; a differently shaped repository writes one. Unknown keys are ignored without a warning, so a newer server can add keys without breaking an older one.

### Scope Boundaries

The configuration surface is deliberately closed: no plugin system and no keys beyond the table, because new keys arrive only when a repository needs them. No remote claim source: `source` reserves the table shape, only `filesystem` is implemented, and any other value warns and falls back. No migration of existing record or document names — `serial` with `record = 5` reproduces the old `00001-folder` shape exactly. No change to the workflows' addressing rules; only the roots they read.

## Anti-patterns

| Anti-pattern                     | Why it fails                                                                                                            | Correct approach                                                      | Source                                                           |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Agent-formatted claim names      | Callers left-padding from remembered convention disagree under concurrency and drift when a repository changes `record` | The server returns the finished name; the agent applies no formatting | [ADR-20261210-02](../../docs/20261210-02-custom-config/index.md) |
| Formatting split across the wire | Returning claim components moves formatting back to the agent, the wrong split                                          | Return one complete name string                                       | [ADR-20261210-02](../../docs/20261210-02-custom-config/index.md) |
| Fail-fast on bad configuration   | An agent-facing server that dies on one typo is worse than one that runs with defaults and says so                      | Warn on stderr and fall back per field                                | [ADR-20261210-02](../../docs/20261210-02-custom-config/index.md) |
| `wiki/` as a format requirement  | Nesting kept for a prefix with no spec standing                                                                         | Page id is the path minus `.md` within the configured bundle root     | [ADR-20261210-02](../../docs/20261210-02-custom-config/index.md) |

## Contradictions

None detected.

## Related

- [Workflows](workflows.md): the engine configuration adapts to any repository, and the templates that read the roots as variables.
- [Knowledge Graphs](knowledge-graphs/index.md): the bundle and records trees the two roots select.
- [Install Experience](install-experience.md): the installer that reads and writes `config.toml`'s root keys.

## Evolution

| Date       | ADR                                                              | Key Decision                                                                                                                                                                | Change                                                                                          |
| ---------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 2026-12-10 | [ADR-20261210-02](../../docs/20261210-02-custom-config/index.md) | Repository-independent configuration: `config.toml` discovered project-over-user, server-owned claim naming, configurable bundle and records roots, template path variables | Domain introduced; defaults landed repository-fitted, and the repository commits no config file |

## Research

### Record homes and caller-visible roots

`docs { next }` returns the finished record name — the name is the record folder, used verbatim — yet the folder is never created. The follow-up call the field documentation instructs, `docs { next: { record, name } }`, fails `not_found` until the record folder is made by hand. `adrs.path` and `okf.path` resolve from configuration, and no tool mode returns either root to a caller. The templates that build ADR references therefore hardcode the location — the `src/` convention with a serial claim shape — instead of deriving links from the configured roots. This repository keeps records in `docs` under calendar names, so every template-written ADR link points at a folder that does not exist.

The direction: record homes materialize at allocation; the roots become caller-visible through a `docs` path mode; template ADR references derive from configuration — ending the `not_found` follow-up and the hardcoded `src/` links. Narrowing the field documentation to "the record folder must already exist" is rejected: it contradicts the tool's purpose.

Source: [ADR-20261215-01](../../docs/20261215-01-adr-src-path/index.md)

## Implementation References

- `apps/loop/src/config.ts`
- `apps/loop/src/tools/okf/idx.ts`
- `apps/loop/src/tools/docs/next.ts`
- `apps/loop/src/main.ts`
