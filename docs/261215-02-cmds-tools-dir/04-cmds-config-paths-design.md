---
title: 'cmds config paths — post-landing amendment'
description: 'stage 03 amendment, ruled after its flight landed — the engine resolves {okf} and {adrs} in commands from the config paths it already passes to pages'
---

# cmds config paths — post-landing amendment

## Problem

Stage 03's design resolved one engine-held fact: the `_cmds/` file path. Commands that need a second engine-held fact — the bundle and records roots from `config.toml` — had no answer. An author binding the mechanical lint either hardcoded a relative `--wiki` (cwd-fragile) or left the path to the flight's guess. The paths are not judgment: the engine reads them from config and already passes them to every rendered page as `{okf}` and `{adrs}`.

## The amendment

Ruled post-landing, so it records here rather than in `03-cmds-tables-design.md`:

- `{okf}` and `{adrs}` resolve in command/args text to the config-supplied bundle and records paths — the same values `paths(config)` hands the workflow's pages. A script takes the path from the same source the pages do.
- The substitution is the `filename` class of resolution: a fact in engine possession, not judgment. No other `{braced}` word resolves — those stay hints for the flying LLM.

## Scope

- `cmds()` resolves the two tokens from the config paths it already receives.
- `mechanical.py` takes `--wiki` (default `adrs/wiki`, its home layout), accepts `docs/<adr>/index.md` alongside `src/<slug>/index.md` in its ADR-link checks, and generalizes the `@rexun/` package pattern.
- The `okf/lint` binding: `args = ["--wiki", "{okf}", "--changed"]`.
