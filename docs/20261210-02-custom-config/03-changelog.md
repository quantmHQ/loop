---
title: Custom Config Changelog
description: Repository-independent roots and claim naming from config.toml
---

# Changelog: Custom Config

## Summary

The engine reads its OKF bundle root and records root from `config.toml`, and allocates claim names from the configured strategy and widths. Templates receive both roots as `{{ okf }}` and `{{ adrs }}` instead of hardcoded paths. Defaults fit this repository: records in `docs`, the bundle in `.okfs`, calendar claims with two-digit record and document numbers.

## Interface

`config.toml` lives in the agent directory, at `<project root>/.agents/quantm/config.toml` or `~/.agents/quantm/config.toml`.

Discovery starts at the current working directory and walks up to the nearest ancestor that contains `.agents/quantm`, which becomes the project root. When no ancestor carries the directory, the working directory is the project root. The user file is read first; the project file merges over it per key, so a project value wins and a user-only value survives.

A relative path in the project file resolves against the project root; a relative path in the user file resolves against `$HOME`. A leading `~` expands to `$HOME`, and an absolute path is unchanged. Each file resolves before the merge.

The schema:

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

| Key                                      | Type    | Default        | Rule                   |
| ---------------------------------------- | ------- | -------------- | ---------------------- |
| `okf.path`                               | string  | `<root>/.okfs` | OKF bundle root        |
| `adrs.path`                              | string  | `<root>/docs`  | records root           |
| `adrs.claim.source`                      | string  | `filesystem`   | only `filesystem`      |
| `adrs.claim.filesystem.padding.strategy` | string  | `calendar`     | `serial` or `calendar` |
| `adrs.claim.filesystem.padding.record`   | integer | `2`            | 1 or more              |
| `adrs.claim.filesystem.padding.doc`      | integer | `2`            | 1 or more              |

Unknown keys are ignored without a warning.

## Error policy

Configuration never blocks startup. A missing file contributes nothing. A read or TOML parse failure writes one warning to stderr and ignores that file. An invalid value writes one warning naming the file and key, and drops that field before the merge, so the other file or the default supplies the value. Warnings go to stderr because stdout carries the MCP protocol. `loadConfig()` does not throw on a bad file.

## Config module

`src/config.ts` exports the `Config`, `Claim`, `Padding`, and `Options` types, plus:

- `resolveConfig({ cwd?, home?, warn? })`: locates the project root, reads and validates both files, resolves their paths, merges user then project, and fills defaults. It returns `root` (the project root), `okf.path`, `adrs.path`, and the claim settings.
- `loadConfig()`: calls `resolveConfig()` once with the process values, caches the result, and returns the cache on later calls.
- `paths(config)`: renders the two roots for template prose. A root inside the project becomes project-relative; one outside or absolute stays absolute; the project root itself renders as `.`.

The default warning is `[config] <message>` on stderr.

## OKF bundle root

`src/tools/okf/idx.ts` uses `config.okf.path` directly as the bundle root. A page id is the file path relative to that root without `.md`. `index.md` and `log.md` are reserved and skipped at every level; a markdown file without a `type` frontmatter key is not a concept. A root `index.md` supplies the one-line summaries for `Spec` pages through its `## Specs` catalog. The mtime stamp walks the same root as the index. A link that stays inside the bundle becomes a page link; a link that resolves outside the bundle into the records root becomes a cited record id.

## Claim naming

`src/tools/docs/next.ts` owns the name. `docs.next` takes `{ record?, name }` and returns `{ name }`; the caller applies no padding. `name` must match `^[a-z][a-z0-9-]*$`; `record` must match `^[a-z0-9][a-z0-9-]*$`.

Without `record`, the allocator writes in `adrs.path`. With `record`, it writes in `join(adrs.path, record)`; a missing directory returns `not_found: <dir>` with `isError`.

Serial allocation reads the leading integer of each entry, including legacy `3.claim` files, and takes the next number. Calendar allocation reads `<yyyymmdd>-<seq>` entries for the server's local date and takes the next sequence of that day; a calendar-shaped name never counts as serial. Document allocation reads the leading integer of each entry in the record folder and takes the next number.

The formed names are `<pad(record)>-<name>`, `<yyyymmdd>-<pad(record)>-<name>`, and `<pad(doc)>-<name>`. Padding uses `padStart` and never truncates a wider number. The date uses local time. Allocation writes `<key>.claim` with the `wx` flag, retries on `EEXIST`, and gives up after 1000 attempts.

## Template adaptation

`src/main.ts` passes `paths(config)` into `leap` as render context, so templates read `{{ adrs }}` and `{{ okf }}`. The path literals for records and the bundle are replaced throughout `src/templates`. The one remaining `adrs/` literal is `adrs/tools/lint_mechanical.py` in `okf/distill/steps/lint.njk`, which names a linter path rather than a configured root.

## This repository

This repository commits no `.agents/quantm/config.toml`; it relies on the defaults. Records live in `docs`, the bundle root is `.okfs`, and names such as `20261210-01-control-grammer` use the calendar strategy with a two-digit record sequence and two-digit document numbers.

## Verification

`pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --parallel=1` passes all four targets. The test run is 17 suites and 96 tests, including 9 config tests and 10 `next` tests.

The repository renders its templates with `{{ adrs }}` and `{{ okf }}`; `resolveConfig` produces `docs` and `.okfs` for this working tree with no file present.
