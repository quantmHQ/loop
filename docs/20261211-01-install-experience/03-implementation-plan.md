---
title: Implementation Plan
description: Build the --install experience in @quantm.io/loop
---

# Implementation Plan

`02-install-ux.md` is the contract. This plan is the build order that reaches it.

## Shape

`--install` is a CLI path in the published bin, not an MCP tool. It runs before `serveStdio` and exits.

Each harness gets three artifacts: the MCP server entry, the `quantm` skill, and the `quantm` agent.

Interactive mode can also write the OKF bundle and records paths to the configuration file.

## Phases

Each phase leaves the package green: `build`, `test`, `typecheck`, `lint`.

### Phase 1: Argument Parsing

Files:

- `src/install/args.ts`: parse `argv` into a command.
- `src/install/args.spec.ts`
- `src/main.ts`: dispatch to install or serve.

Types:

```ts
type Command =
  | { kind: 'serve' }
  | {
      kind: 'install';
      harnesses: Harness[];
      scope: 'global' | 'project';
      dryRun: boolean;
      force: boolean;
    };
```

Rules:

- `loop` with no arguments serves.
- `--install` with no harness names runs interactively only on a TTY.
- `--project` selects project scope; `global` is the default.
- Unknown flags exit 1 with the usage line.

Acceptance: `args.spec.ts` covers every flag combination and the TTY guard. `loop` still serves over stdio.

### Phase 2: Detection and Planning

Files:

- `src/install/detect.ts`: probe for OpenCode, Claude Code, Cursor.
- `src/install/plan.ts`: turn options into an ordered action list.
- `src/install/plan.spec.ts`

```ts
interface Action {
  harness: Harness;
  scope: 'global' | 'project';
  kind: 'server' | 'skill' | 'agent';
  path: string;
  state: 'new' | 'same' | 'conflict' | 'unreadable' | 'shared';
  detail: string;
}
```

Rules:

- `plan` is pure. It takes `{ options, home, cwd, env }` and reads files, but writes nothing.
- Paths resolve as in `01-harness-capabilities.md`.
- A skill path shared by two harnesses appears once with `shared`.

Acceptance: fixtures in a temp home produce the exact action list for each harness, scope, and conflict state.

### Phase 3: Safe Writes

Files:

- `src/install/edit.ts`: JSON and JSONC merge with backup.
- `src/install/edit.spec.ts`

Rules:

- Back up every file to `file.bak` before the first edit.
- OpenCode JSONC is edited with `jsonc-parser`; comments and unrelated keys survive.
- Cursor `mcp.json` is merged as JSON.
- An identical entry is a no-op.
- A different entry is a conflict unless `force`.
- An unparseable file is reported and skipped.

Acceptance: a fixture with comments and unrelated keys round-trips unchanged except for the added `quantm` entry. A second run changes nothing.

### Phase 4: Artifacts

Files:

- `src/install/skills.ts`: copy `skills/quantm` from the package.
- `src/install/agents.ts`: render the agent file per harness.
- `src/install/agents.spec.ts`

Rules:

- Skills copy from `join(__dirname, 'skills')` so the prebuilt package works under npx.
- The agent body is one shared template. Only the frontmatter differs: OpenCode (`mode: subagent`, permissions), Claude (`tools: mcp__quantm__*`, `mcpServers`), Cursor (plain frontmatter).
- Identical content is skipped. Different content is a conflict unless `force`.

Acceptance: each harness gets a parseable frontmatter and the same body.

### Phase 5: Sources Config

Files:

- `src/install/sources.ts`: read and update `.agents/quantm/config.toml`.
- `src/install/sources.spec.ts`

Rules:

- Read existing values as prompt defaults; fall back to `.okfs` and `docs`.
- Resolve relative paths from the project root for the project file, and from `$HOME` for the user file.
- Update only the keys whose value changed. Keep every other key, including claim padding.
- Write no file when both values are the default and no file exists.

Acceptance: a fixture with claim padding keeps it byte for byte after a path update. A defaults-only run creates no file.

### Phase 6: Interactive Flow

Files:

- `src/install/prompt.ts`: `node:readline/promises` wrappers.
- `src/install/report.ts`: `✓`, `=`, `✗` lines and the next-steps line.
- `src/install/run.ts`: orchestration.

Rules:

- Prompts exactly: harnesses, scope, sources, confirm.
- Empty input takes the default.
- Invalid input re-asks.
- `n` cancels with exit 0. Ctrl+C exits 130.
- Non-TTY never prompts and never reads stdin.
- One harness failing does not stop the others; exit 1 at the end.

Acceptance: the transcripts in `02-install-ux.md` reproduce against a temp home.

### Phase 7: Documentation and Release

Files:

- `apps/loop/README.md`: add the `--install` quick start.
- `apps/loop/CHANGELOG.md`: the feature entry via `nx release`.

Acceptance: `npx -y @quantm.io/loop --install --dry-run` matches the README snippets.

## File Tree

```text
apps/loop/src/install/
├── args.ts
├── detect.ts
├── plan.ts
├── edit.ts
├── sources.ts
├── skills.ts
├── agents.ts
├── prompt.ts
├── report.ts
├── run.ts
└── *.spec.ts
```

## Dependencies

- `jsonc-parser`: one small dependency for comment-preserving JSONC edits.

No prompt library. `node:readline` is enough for three questions.

## Testing

- Unit tests for args, detection, planning, editing, TOML updates, and rendering.
- Every test runs against a temp home directory; no test reads or writes the real `~`.

## Risks

- `~/.claude.json` is managed by Claude Code. The installer never edits it. The server is inlined in the agent file.

## Out of Scope

- `--uninstall`
- Claude Desktop
- Windows-specific path handling
- Version pinning policy
