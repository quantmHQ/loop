---
title: Custom Config
description: Implementation plan for repository-independent configuration
---

# Plan: Repository-Independent Configuration

## Scope

Change only `apps/loop`. Add one config module. Adapt two tools. Adapt template path literals. Add one repo config file.

No new workflow. No migration of existing names. No change to the MCP transport.

## Sequence

Use five commits. Each commit must build, typecheck, lint, and test green.

1. Config module and its tests.
2. OKF bundle root in `idx.ts`.
3. Claim naming in `next.ts` and its tests.
4. Template path variables.
5. Repo config `.agents/quantm/config.toml`.

## Configuration File

### Location and discovery

- Project file: `<project>/.agents/quantm/config.toml`.
- User file: `~/.agents/quantm/config.toml`.
- Discovery starts at the current working directory. Walk up to the first ancestor with `.agents/quantm/config.toml`. That ancestor is the project root.
- If no project file exists, use only the user file.
- If no file exists, use the defaults.

### Relative paths

- A relative path in the project file resolves against the project root. The project root is the parent of `.agents`.
- A relative path in the user file resolves against `$HOME`.
- Expand a leading `~`.
- Keep an absolute path unchanged.
- Resolve each file before the merge. Do not resolve after the merge.

### Merge

Read the user file first. Then merge the project file over it. A project key wins over a user key.

## Schema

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

| Key                   | Type    | Default                                        | Rule                   |
| --------------------- | ------- | ---------------------------------------------- | ---------------------- |
| `okf.path`            | string  | nearest `adrs` bundle with `wiki`, else `adrs` | OKF bundle root        |
| `adrs.path`           | string  | `adrs/src`                                     | records root           |
| `adrs.claim.source`   | string  | `filesystem`                                   | only `filesystem`      |
| `...padding.strategy` | string  | `serial`                                       | `serial` or `calendar` |
| `...padding.record`   | integer | `5`                                            | must be 1 or more      |
| `...padding.doc`      | integer | `2`                                            | must be 1 or more      |

Unknown keys are ignored without a warning. A newer server can add keys without a break for an older one.

## Error Policy

Configuration must never stop the server.

- File read error or TOML parse error: write one warning to stderr. Ignore that file.
- Invalid value: write one warning to stderr. Drop that field before the merge. The other file can supply the value. If no file supplies it, use the default.
- Write warnings to stderr. Stdout carries the MCP protocol.
- Do not throw from `loadConfig()`.

## Config Module

Create `apps/loop/src/config.ts`.

```ts
export interface Padding {
  strategy: 'serial' | 'calendar';
  record: number;
  doc: number;
}

export interface Claim {
  source: 'filesystem';
  padding: Padding;
}

export interface Config {
  okf: { path: string };
  adrs: { path: string };
  claim: Claim;
}

export interface Options {
  cwd?: string;
  home?: string;
}

export function resolveConfig(options?: Options): Config;
export function loadConfig(): Config;
```

### `resolveConfig`

Keep it pure. It reads the file system, but it takes `cwd` and `home` as inputs. Tests use temporary directories.

Steps:

1. Find the project file and the project root.
2. Read and parse each file with `smol-toml`.
3. Validate each field.
4. Resolve the paths of each file.
5. Merge user, then project.
6. Fill the defaults.

### `loadConfig`

Call `resolveConfig()` once with the process values. Cache the result. Return the cache on later calls.

## OKF Bundle Root

Change `apps/loop/src/tools/okf/idx.ts`.

- `find()` returns `config.okf.path`.
- If `okf.path` is the default, keep the walk-up. Walk up for `adrs/wiki`. Return its `adrs` parent.
- `build()` uses the bundle root directly. Do not append `wiki`.
- Page id is the file path relative to the bundle root, minus `.md`.
- Skip `index.md` and `log.md` at every level. OKF reserves both names.
- A page needs frontmatter with a `type` key. A file without `type` is not a concept.
- Keep `curator.md` and `removed.md` as data files at the bundle root.
- `specs()` must accept a root `index.md` with frontmatter. OKF v0.3 permits it only at the root.
- `stamp()` walks the same root as `build()`.

## Claim Naming

Change `apps/loop/src/tools/okf/next.ts`.

```ts
export const NEXT_SCHEMA = z.object({
  record: z.string().trim().min(1).optional(),
  name: z
    .string()
    .trim()
    .regex(/^[a-z][a-z0-9-]*$/),
});

export const NEXT_OUTPUT_SCHEMA = z.object({
  name: z.string(),
});
```

The tool returns `{ name }` only. The name is complete and uses no padding instruction.

### Roots

- Without `record`: root is `config.adrs.path`.
- With `record`: root is `join(config.adrs.path, record)`.
- `record` is a record name. Reject a separator or `..`.
- If the record directory does not exist, return a tool error with the path.

### Record allocation

1. Read the entries of the root.
2. Parse the leading integer of each entry. A file named `3.claim` gives `3`.
3. For `serial`: `next = max + 1`.
4. For `calendar`: get the local date as `yyyymmdd`. Take the maximum sequence with that date prefix. `next = max + 1`.
5. Form the name. Serial: `<pad(next, record)>-<name>`. Calendar: `<yyyymmdd>-<pad(next, record)>-<name>`.
6. Create `<formed>.claim` with `flag: 'wx'`.
7. On `EEXIST`, increment and retry. Stop after 1000 tries.
8. Return `{ name: formed }`.

### Document allocation

1. `record` is given. Read the entries of the record directory.
2. Parse the leading integer of each entry.
3. `next = max + 1`.
4. Form the name as `<pad(next, doc)>-<name>`.
5. Claim it as above.
6. Return `{ name: formed }`.

### Helpers

```ts
const pad = (n: number, width: number): string => String(n).padStart(width, '0');

const bucket = (d = new Date()): string => `${d.getFullYear()}${pad(d.getMonth() + 1, 2)}${pad(d.getDate(), 2)}`;
```

- `pad` never truncates. A number wider than the width keeps all digits.
- `bucket` uses local time, not UTC. State this in the tool description.
- The claim file is the atomic lock. Two processes can win the same number only if the file system breaks `wx`.

## Template Adaptation

`leap()` passes the resolved roots to nunjucks:

```ts
{ ...params, adrs: config.adrs.path, okf: config.okf.path }
```

Replace the path literals in `src/templates`:

| Current literal                                       | Replacement                                      |
| ----------------------------------------------------- | ------------------------------------------------ |
| `adrs/src`                                            | `{{ adrs }}`                                     |
| `adrs/wiki/`                                          | `{{ okf }}/`                                     |
| `adrs/index.md`, `adrs/curator.md`, `adrs/removed.md` | `{{ okf }}/index.md` and the same for the others |
| `adrs/wiki/log.md`                                    | `{{ okf }}/log.md`                               |
| `wiki/domains/<path>.md` in payload examples          | `domains/<path>.md`                              |

- Keep the literal `adrs/` only in prose that names the ADR system, not a path.
- Verify with `grep -rn 'adrs/\|wiki/' apps/loop/src/templates`.

## Repo Configuration

Create `.agents/quantm/config.toml` in this repo:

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

Evidence: `docs/20261210-01-control-grammer/01-spec.md` uses `record = 2` and `doc = 2`.

## Dependency

Run this command:

```sh
pnpm --filter @quantm.io/loop add smol-toml
```

The registry resolves the current version. Do not pin from memory.

## Tests

### `config.spec.ts`

- No file: all defaults.
- Project only: project values.
- User only: user values.
- Both: a project key wins, a user-only key survives.
- Malformed project TOML: a warning and the user values.
- Invalid `strategy`: a warning and the default.
- `record = 0`: a warning and the default.
- Unknown key: no warning and no failure.
- Relative `path` in the project file: resolves from the project root.
- Relative `path` in the user file: resolves from `$HOME`.
- `~` expands.
- `loadConfig()` does not throw on a bad file.

### `next.spec.ts`

- Serial record with `record = 5`: `00003-auth-redesign`.
- Calendar record with `record = 2`: `20261210-03-auth-redesign`.
- Document with `doc = 2`: `02-rollout-notes`.
- Existing claim: the next number wins.
- Existing legacy claim `3.claim`: counts as 3.
- Custom `[adrs] path`: the claim lands under it.
- Missing record directory: a tool error.
- Bad `name` (`Auth`, `../x`): a validation error.
- `record` with a separator: a validation error.
- Two calls in a row: different names.
- A number wider than the width is not truncated.

### Template check

- Render every address with `leap()` in a test. Assert that no output contains a literal `adrs/` or `wiki/`.

## Verification

```sh
pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache
```

Then check the built server over stdio in a temporary repo:

1. Write a config with `serial`.
2. Send `initialize`.
3. Send `tools/call` for `next` with `{ name: "demo" }`.
4. Write a config with `calendar`.
5. Repeat and compare the names.
6. Send `tools/call` for `next` with the returned record.
7. Check the claim files on disk.
