---
title: Install Experience
description: What happens when you run npx -y @quantm.io/loop --install
---

# Install Experience

`--install` adds three items to a harness:

- the MCP server entry,
- the `quantm` skill, for the caller agent,
- the `quantm` agent, which runs the workflows.

These three items are one unit. The program does not offer a subset. A caller sends work to an agent. If the agent does not exist, the caller cannot do its work.

Interactive mode also asks for the OKF bundle and records paths. It writes a configuration file only when a value differs from the default.

`01-harness-capabilities.md` gives the files and schemas for each harness.

## Invocation

```sh
npx -y @quantm.io/loop --install
```

The program handles `--install` before it starts the stdio server. If you give no arguments, the program serves MCP over stdio as before.

You can use the interactive mode only when stdin and stdout are terminals. If they are not terminals, the non-interactive rules apply.

## Detection

The program checks each harness:

| Harness     | The program finds it when                                        |
| ----------- | ---------------------------------------------------------------- |
| OpenCode    | `opencode` is on `PATH`, or `~/.config/opencode` exists          |
| Claude Code | `claude` is on `PATH`, or `~/.claude` exists                     |
| Cursor      | `~/.cursor` exists, or `.cursor` exists in the working directory |

Detection controls what the program offers. It does not control what the program installs.

## Journey

### Start

```text
$ npx -y @quantm.io/loop --install

quantm 0.0.2
```

The program shows no banner and no spinner. The npx download is the only delay.

### Harnesses Found

```text
Found:
  1  OpenCode      ~/.config/opencode
  2  Claude Code   ~/.claude
  3  Cursor        ~/.cursor

Install for [1,2,3]:
```

### No Harness Found

```text
No harness found.

Supported:
  OpenCode
  Claude Code
  Cursor

Request another harness: https://github.com/quantmHQ/loop/issues
```

The program exits with code 1.

### Harness Prompt

The program always asks this question, even when it finds one harness. The list shows only the harnesses that the program found.

The prompt accepts:

- numbers: `1,3`
- names: `opencode,cursor`
- `all`
- empty input, which selects all found harnesses

If the input is not valid, the program shows `Choose from: opencode, claude, cursor.` and asks again. The prompt does not stop on a typing error.

### Scope Prompt

```text
Scope [global]:
```

The prompt accepts `global`, `project`, `g`, `p`, or empty input. Empty input selects `global`.

### Sources Prompt

```text
Sources (read by the MCP server):
  OKF bundle [.okfs]:
  Records    [docs]:
```

The default is the value in an existing configuration file. If no file exists, the default is `.okfs` and `docs`.

The prompt accepts a relative or absolute path. Empty input keeps the default. The program shows the resolved path, so the scope is visible:

```text
OKF bundle [.okfs]: adrs/wiki
  → /Users/ysf/Work/quantm/quantm/adrs/wiki
```

The program writes to `.agents/quantm/config.toml` in project scope, or `~/.agents/quantm/config.toml` in global scope. It writes only the keys whose value differs. If both values are the default and no file exists, it writes no file.

### Preview

```text
Will write:
  OpenCode (global)
    ~/.config/opencode/opencode.json         + MCP server "quantm"  (backup .bak)
    ~/.agents/skills/quantm/SKILL.md         new
    ~/.config/opencode/agents/quantm.md      new
  Claude Code (global)
    ~/.claude/skills/quantm/SKILL.md         new
    ~/.claude/agents/quantm.md              new
  Cursor (global)
    ~/.cursor/mcp.json                      + MCP server "quantm"  (backup .bak)
    ~/.agents/skills/quantm/SKILL.md         shared with OpenCode
    ~/.cursor/agents/quantm.md              new
  Config
    ~/.agents/quantm/config.toml            okf .okfs · records docs

Continue? [Y/n]:
```

Each line shows the action and the reason: `new`, `+ MCP server`, `shared`, `already installed`, or `conflict (use --force)`. Press Enter to continue.

The Config block lists only the keys that the program writes. If both values are the default, the block reads:

```text
  Config
    defaults, no file written
```

If the program cannot parse the configuration of a harness, it marks the harness `cannot edit (invalid JSON)` and skips it. It never rewrites the file.

### Cancel

If you type `n`, the program shows `Cancelled. Nothing written.` and exits with code 0. If you press Ctrl+C, the program exits with code 130. In both cases, the program writes nothing.

### Results

```text
✓ OpenCode    server added · skill installed · agent installed
= Cursor      already installed
✗ Claude Code failed: ~/.claude/agents/quantm.md exists with different content
```

The program shows one line for each harness:

- `✓` means written.
- `=` means skipped.
- `✗` means failed.

If one harness fails, the other harnesses continue. The exit code is 1 if a line shows `✗`.

### Next Steps

```text
Restart OpenCode and Claude Code to load quantm.
```

The program names only the harnesses that it wrote to. Nothing follows this line.

### Run Again After a Full Install

The program shows no prompt:

```text
quantm is already installed for OpenCode, Claude Code.
```

The program exits with code 0.

## Flags

```sh
npx -y @quantm.io/loop --install                    # interactive
npx -y @quantm.io/loop --install opencode claude    # named harnesses
npx -y @quantm.io/loop --install --project          # repo scope; default global
npx -y @quantm.io/loop --install --dry-run          # full plan, no writes
npx -y @quantm.io/loop --install --force            # overwrite conflicts
```

`--dry-run` runs the complete planning path. It shows the target paths, the snippets, and the change list. It writes nothing. Use it for documentation and for agents.

`--force` replaces a conflicting server entry or skill with different content.

## Non-Interactive Mode

If there is no TTY, the program never shows a prompt and never reads stdin.

- If you name harnesses on the command line, the program installs them.
- If you do not name a harness, the program shows the detected set and the usage line, then exits with code 1.
- The program writes nothing without a prompt answer or a named harness.
- The program does not write a configuration file. The server defaults apply.

## Write Rules

- Before the program edits a file, it makes a backup copy (`file.bak`).
- If the entry or the skill content is the same, the program reports `already installed` and skips it.
- If the content at a path is different, the program reports a conflict and skips it. `--force` replaces it.
- The program edits OpenCode JSONC with a parser that keeps comments. If a file is not valid JSONC, the program does not touch it. It shows the snippet instead.
- The program edits configuration files directly. It never runs another tool.
- If a configuration file is malformed or unreadable, the program skips it, shows the snippet, and continues with the other harnesses.
- The TOML configuration gets the same care: only changed keys are updated, every other key stays.

## Exit Codes

| Code | Meaning                                                      |
| ---- | ------------------------------------------------------------ |
| 0    | Installed, skipped, already installed, or cancelled with `n` |
| 1    | No harness found, bad usage, or a write failed               |
| 130  | Interrupted with Ctrl+C                                      |

## Out of Scope

- `--uninstall`
- Claude Desktop, which reads `claude_desktop_config.json` and supports neither skills nor agents
- Remote or cloud agents, which read their own team configuration
- Version pinning policy for the recorded server command
