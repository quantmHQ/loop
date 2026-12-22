---
type: Domain
title: Configuration
description: how a repository adopts the workflow engine without editing it — one config file deciding where knowledge lives and how records are named
donts: Not about the authored workflows themselves, not about the runtime that loads and flies them, not about the installer that materializes the configuration.
parent: root
timestamp: 2026-12-21
---

# Configuration

> how a repository adopts the workflow engine without editing it — one config file deciding where knowledge lives and how records are named

## Problem

The engine shipped fitted to one repository: its records root, its bundle root, and its page-id shape were hardcoded. Records read from one directory, the knowledge bundle from another, and every page id carried a `wiki/` prefix no OKF rule requires. The same engine facing a different repository could not serve it, and no repository could adopt a different layout without editing the tool. The claim tool returned a bare integer to left-pad, so concurrent agents formatted names from remembered conventions and calendar naming was out of reach. One file must resolve both roots and the claim grammar, adapting the engine to any repository and enriching any workflow without source edits.

## Architecture

### The Config File

The authored config file is `<project root>/quantm.toml` for the project and `~/.config/quantm/config.toml` for the user. `.agents/quantm/` remains the only discovery marker and the artifact home; the project file is not a second marker. Discovery starts at the working directory and walks up to the nearest ancestor containing `.agents/quantm/`. That ancestor is the project root; with no ancestor, the working directory is it and the project file is `<cwd>/quantm.toml`.

No project file means the user file alone; no file at all means the defaults. The TOML file outranks and shadows its YAML twin at the same location. The old agent-directory locations have no read fallback.

The user file is read first and the project file merges over it, so per key the project wins and a user-only value survives. Paths resolve per file before the merge. A relative path in the project file resolves against the project root; one in the user file against `$HOME`. A leading `~` expands; an absolute path stays.

### Two Roots

`adrs.path` is the records root: the parent of claim-named records and documents. `okf.path` is the OKF bundle root. A concept id is the file path within the bundle minus `.md`, nothing else; the same rule covers any bundle.

The OKF bundle reserves a small set of filenames for its own artifacts. A page is a concept only when its frontmatter carries `type`. The reserved root index carries frontmatter and supplies the one-line summaries behind Spec pages. A link that stays inside the bundle is a page link; one that resolves outside into the records root becomes a cited record id.

### Claim Naming

`docs.next` takes `{ record?, name }` and returns `{ name }`, the finished name. `00003-auth-redesign` names a serial record; `261210-03-auth-redesign` a calendar record; `02-rollout-notes` a document inside a record. The caller applies no formatting.

One owner for the name: the server holds the config, the clock, and the atomic claim. It therefore also holds the date bucket and the widths. Splitting that between agent and server produces disagreement the moment a request straddles midnight or a repository changes `record`.

Serial allocation scans the leading integer of every entry and takes the next number; legacy bare claim files count. Calendar allocation scans `<yymmdd>-<seq>` entries for the server's local date and takes the next sequence of that day. A calendar-shaped name never counts as serial. Recognition is wider than minting: the calendar pattern `^(\d{6}|\d{8})-(\d+)-` matches both the minted six-digit `yymmdd` shape and the legacy eight-digit `yyyymmdd` shape. Legacy eight-digit names therefore skip the serial count and contribute nothing to new calendar sequences.

The bucket is assigned together with the sequence, so a straddled midnight cannot disagree by construction. Document allocation scans the leading integer inside the record and pads to the document width. Padding never truncates: a number wider than its width keeps all its digits.

The claim file is the atomic lock: allocation creates it exclusively and retries on a collision, giving up after a thousand tries. Two processes can win the same number only if the filesystem breaks the exclusive create. Without `record` the claim lands at the records root; with `record`, inside that record. A missing record directory is a tool error; a `record` value carrying a separator or traversal is rejected, and names are lowercase slugs.

### Template Path Variables

Resolved roots render into the `leap` context as `{{ adrs }}` and `{{ okf }}`. Templates carry no literal records or bundle paths; the literal `adrs/` appears only in prose that names the ADR system, never as a path. The same templates render one repository's paths and this repository's `docs` and `.okfs`: the layout is configuration, not source.

### Error Policy

Configuration never prevents startup. A file that cannot be read or parsed warns once on stderr and is ignored. An invalid value warns, naming the file and key, and drops that field before the merge. The other file or the default supplies it. Warnings go to stderr because stdout carries the protocol. The stance: an agent-facing server that dies on one typo is worse than one that runs with defaults and says so.

### Configuration Keys

| Key                                      | Default        | Governs                                   |
| ---------------------------------------- | -------------- | ----------------------------------------- |
| `okf.path`                               | `<root>/.okfs` | OKF bundle root                           |
| `adrs.path`                              | `<root>/docs`  | records root                              |
| `adrs.claim.source`                      | `filesystem`   | claim allocator; only `filesystem` exists |
| `adrs.claim.filesystem.padding.strategy` | `calendar`     | `serial` or `calendar`                    |
| `adrs.claim.filesystem.padding.record`   | `2`            | record-name width, 1 or more              |
| `adrs.claim.filesystem.padding.doc`      | `2`            | document-name width, 1 or more            |

The defaults are fitted to this repository: records in `docs`, the bundle in `.okfs`, calendar claims with two-digit record and document numbers. This repository therefore carries no config file; a differently shaped repository writes one. Unknown keys are ignored without a warning, so a newer server can add keys without breaking an older one.

### Scope Boundaries

The configuration surface is deliberately closed: no plugin system and no keys beyond the table, because new keys arrive only when a repository needs them. No remote claim source: `source` reserves the table shape, only `filesystem` is implemented, and any other value warns and falls back. No migration of existing record or document names: `serial` with `record = 5` reproduces the old `00001-folder` shape exactly. No change to the workflows' addressing rules; only the roots they read. No key renames, no config API, no environment layering, and no formats beyond the toml-over-yaml pair.

## Anti-patterns

| Anti-pattern                               | Why it fails                                                                                                                                                    | Correct approach                                                                                                                          | Source                                                       |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Agent-formatted claim names                | Callers left-padding from remembered convention disagree under concurrency and drift when a repository changes `record`                                         | The server returns the finished name; the agent applies no formatting                                                                     | [ADR-261210-02](../../docs/261210-02-custom-config/index.md) |
| Formatting split across the wire           | Returning claim components moves formatting back to the agent, the wrong split                                                                                  | Return one complete name string                                                                                                           | [ADR-261210-02](../../docs/261210-02-custom-config/index.md) |
| Fail-fast on bad configuration             | An agent-facing server that dies on one typo is worse than one that runs with defaults and says so                                                              | Warn on stderr and fall back per field                                                                                                    | [ADR-261210-02](../../docs/261210-02-custom-config/index.md) |
| `wiki/` as a format requirement            | Nesting kept for a prefix with no spec standing                                                                                                                 | Page id is the path minus `.md` within the configured bundle root                                                                         | [ADR-261210-02](../../docs/261210-02-custom-config/index.md) |
| Authored config inside generated territory | `.agents/` is ruled never hand-edited, yet the one authored file lived inside it; adoption and debugging start at the repo root and find nothing                | Authored config sits at the repository root: `quantm.toml`; user scope at `~/.config/quantm/`                                             | [ADR-261217-05](../../docs/261217-05-saner-configs/index.md) |
| Recognition narrowed to the mint width     | Recognition missed legacy `yyyymmdd` names after the century drop; they counted as serial integers near twenty million, jumping the next serial to eight digits | Calendar recognition matches both widths, `^(\d{6}\|\d{8})-(\d+)-`; minting stays six-digit                                               | [ADR-261219-01](../../docs/261219-01-calver-yymmdd/index.md) |
| Prompts carrying the record-ID shape       | The shape is owned by the claim configuration: strategy, widths, date. Prompts stating it go stale and imply agents may construct IDs                           | Prompts carry trailer structure and placeholders only (`[#N]`, `ADR-<ID>`); the record ID arrives verbatim and is copied into the trailer | [ADR-261219-01](../../docs/261219-01-calver-yymmdd/index.md) |

## Contradictions

None detected.

## Related

- [Workflows](workflows/index.md): the engine configuration adapts to any repository, and the templates that read the roots as variables.
- [Knowledge Graphs](knowledge-graphs/index.md): the bundle and records trees the two roots select.
- [Install Experience](install-experience/index.md): the installer that reads and writes `quantm.toml`'s root keys, and can remove a stale file it wrote.

## Evolution

| Date       | ADR                                                          | Key Decision                                                                                                                                                                                      | Change                                                                                                                                                                 |
| ---------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-10 | [ADR-261210-02](../../docs/261210-02-custom-config/index.md) | Repository-independent configuration: `config.toml` discovered project-over-user, server-owned claim naming, configurable bundle and records roots, template path variables                       | Domain introduced; defaults landed repository-fitted, and the repository commits no config file                                                                        |
| 2026-12-17 | [ADR-261217-05](../../docs/261217-05-saner-configs/index.md) | Authored config leaves generated territory: project `quantm.toml` at the root, user config under `~/.config/quantm/`, `.agents/quantm/` keeps the marker role, old locations get no read fallback | File locations amended; merge order, keys, path resolution, and error policy unchanged                                                                                 |
| 2026-12-19 | [ADR-261219-01](../../docs/261219-01-calver-yymmdd/index.md) | Calver drops the century: `yymmdd-<seq>`, serial recognition matches both widths, prompts carry no record-ID shape                                                                                | Mint stays six-digit while recognition covers legacy `yyyymmdd`, keeping the serial guard intact; the repository's 23 record folders were renamed and references swept |

## Research

### Record homes and caller-visible roots

`docs { next }` returns the finished record name, and the name is the record folder, used verbatim. The folder itself is never created. The follow-up call the field documentation instructs, `docs { next: { record, name } }`, fails `not_found` until the record folder is made by hand. `adrs.path` and `okf.path` resolve from configuration, and no tool mode returns either root to a caller. The templates that build ADR references therefore hardcode the location: the `src/` convention with a serial claim shape. The links do not derive from the configured roots. This repository keeps records in `docs` under calendar names, so every template-written ADR link points at a folder that does not exist.

The direction: record homes materialize at allocation; the roots become caller-visible through a `docs` path mode; template ADR references derive from configuration. This ends the `not_found` follow-up and the hardcoded `src/` links. Narrowing the field documentation to "the record folder must already exist" is rejected: it contradicts the tool's purpose.

Source: [ADR-261215-01](../../docs/261215-01-adr-src-path/index.md)

## Implementation References

- `apps/loop/src/config.ts`
- `apps/loop/src/tools/okf/idx.ts`
- `apps/loop/src/tools/docs/next.ts`
- `apps/loop/src/tools/docs/next.spec.ts`
- `apps/loop/src/main.ts`
- Reserved bundle filenames: `index.md` and `log.md` reserved at every level of the bundle; `curator.md` and `removed.md` as data files at the bundle root; the root `index.md` may carry frontmatter and supplies the one-line summaries behind Spec pages
