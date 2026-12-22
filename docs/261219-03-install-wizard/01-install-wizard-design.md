# Design: the install wizard

## Context

`loop --install` is four raw readline prompts behind a flag-only CLI (`run.ts:41-95`). Piped, it prints a usage line and exits 1. Interactively, it interrogates: typed indices for harnesses, an unexplained `Scope [global]:`, then two jargon questions — `OKF bundle` and `Records` — asked of a user who has not yet learned what quantm is. Conflicts require knowing `--force` and restarting the command; the ending, `next: qtm setup`, names no place and no action.

The responsibility split is settled: the installer places harness plumbing once, and `qtm setup` owns everything per project — guide block, project config, updates, conflicts (`261217-05/12:11`). This record designs the install surface to match that split. The wizard is the product's entire first impression; it should ask two questions and state everything else.

## Decision

- Decision: the wizard is the only install path. `--install` loses every argument — harness names, `--project`, `--dry-run`, `--force`. One flag remains, because bare `loop` serves MCP on stdio and the two modes must stay distinguishable.
- Decision: the harness list shows detected harnesses only. Undetected harnesses are never rendered or selectable; detection is the wizard's competence statement.
- Decision: zero confirm. The two selections are consent; the wizard writes immediately after them.
- Decision: conflicts are not the wizard's problem. A differing file is skipped and reported; resolution belongs to `qtm setup`.
- Boundary: OKF and records paths are never asked. They default silently; `qtm setup` owns per-project configuration.

## The flow

```
◆  quantm installer — v0.0.39
│
◇  Detected: OpenCode, Claude Code
│
◇  Install quantm for:               space toggle · a all · enter confirm
│  [x] OpenCode
│  [x] Claude Code
│
◇  Install for:
│  ● This machine (~) — available in every project
│  ○ This project only (./)
│
◈  Writing…
│
┌  Done
│  ✓  OpenCode      server · skills · agent
│  ✓  Claude Code   server · agent
│  ✓  Workflows     12 files
│  ✓  Config        ~/.config/quantm/config.toml
│
│  Restart OpenCode and Claude Code, then run qtm setup
│  in a project to finish setup.
└
```

### Opening

Name, version, detection result as statements, not questions. The scan that today is invisible becomes a visible line: the wizard proves competence in its first second. The claude row lists no skills because claude reads them over MCP (`261219-02`).

### Harness selection

- Detected harnesses in registry order (`opencode`, `claude`, `cursor`), all pre-checked. Detection order never leaks into rendering.
- The multiselect grammar hint renders once: `space toggle · a all · enter confirm`.
- Proposed: exactly one detected harness skips the list — there is no question to ask, and the wizard goes straight to scope. Cancel remains Ctrl-C. Rejected: keeping the one-row list for uniformity at the cost of one keystroke on every single-harness machine.
- Deselecting everything quits gracefully: `Cancelled. Nothing written.`

### Scope

- `This machine (~) — available in every project` (default) versus `This project only (./)`, framed by consequence. No `global`, no config-file vocabulary.
- Machine is the default because first-contact intent is "set me up". Project exists for the user who wants one repository touched; under a machine install it should eventually disappear — `qtm setup` absorbing project wiring is direction, not designed here.

### Write and report

- A spinner covers the write. No plan preview, no confirm — the old `Continue?` guarded against three distrust-inspiring jargon questions this flow no longer asks.
- The Done panel is the education surface: per-harness ✓ rows with counts tell the user what quantm is — server, skills, agent, workflows — without a README.
- The report never prints ✓ for a file it did not write. Skipped conflicts render as dim rows with `differs — resolve with qtm setup`.
- Exit code is 1 only when the MCP server entry could not be written — an install without it is useless. Skipped skills, agent, or workflows surface in the report without flipping the code.

## States

| State                                  | Behavior                                                                                                                                                                                      |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nothing detected                       | `No supported harness detected.` plus `quantm installs into OpenCode, Claude Code, and Cursor.` — the catalog survives as text at the only place it is still needed. Exit 1.                  |
| Already installed (all actions `same`) | After both selections, replaces the write: `quantm v0.0.39 is already installed for OpenCode, Claude Code (machine). To update or wire a project, run qtm setup inside your harness.` Exit 0. |
| Partial install                        | Normal flow; the report shows deltas only.                                                                                                                                                    |
| Conflict                               | Skip, dim report row, pointer to `qtm setup`.                                                                                                                                                 |
| Non-TTY                                | One sentence before any prompt: `The installer is interactive. Open a terminal and run: npx -y @quantm.io/loop --install` Exit 1.                                                             |
| Ctrl-C at any prompt                   | `Cancelled. Nothing written.` Exit 0.                                                                                                                                                         |

## Argument removal

- `parse` reduces to three shapes: no arguments → serve, `--install` → wizard, anything else → error. `USAGE` shrinks to match.
- `--dry-run` is gone. Its real question — what would this touch — is answered by the Done report and, for pre-install inspection, by `qtm setup`.
- `--force` is gone with the conflict decision. A rerun over drifted files skips and points at the skill; the skill's update flow over the `[install]` marker stays authoritative (`261217-05/04`).
- Cross-reference to carry into the skill work: the `qtm setup` reference instructs `npx -y @quantm.io/loop --install` for skill reinstalls (`setup.md:52`). That path becomes interactive-only; the wording needs one edit when skill handling is picked up.

## Copy deck

| Element           | String                                                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Opening           | `quantm installer — v<manifest version>`                                                                                        |
| Detection         | `Detected: OpenCode, Claude Code` / `No supported harness detected.`                                                            |
| Harness prompt    | `Install quantm for:`                                                                                                           |
| Scope prompt      | `Install for:`                                                                                                                  |
| Scope options     | `This machine (~) — available in every project` · `This project only (./)`                                                      |
| Progress          | `Writing…` → `Done`                                                                                                             |
| Report row        | `✓ OpenCode — server · skills · agent`                                                                                          |
| Conflict row      | `differs — resolve with qtm setup`                                                                                              |
| Already installed | `quantm v<version> is already installed for <names> (<scope>). To update or wire a project, run qtm setup inside your harness.` |
| Next step         | `Restart <names>, then run qtm setup in a project to finish setup.`                                                             |
| Cancel            | `Cancelled. Nothing written.`                                                                                                   |
| Non-TTY           | `The installer is interactive. Open a terminal and run: npx -y @quantm.io/loop --install`                                       |

## Boundaries

- No scripted or CI install mechanism. Non-TTY means no wizard, and no flags return to reintroduce one; if CI provisioning ever needs a wizardless path, it is designed separately. Trade-off owned: `--install` is unusable in pipes and containers.
- No conflict resolution in the installer. The skip-and-point report is the whole conflict story here; `qtm setup` owns resolution, as it owns updates.
- No path questions, no advanced mode. Defaults are defaults; there is no second tier of questions hiding behind a `Customize?`.
- No uninstall, no doctor, no version management. The wizard installs; nothing else.

## Assumption

The wizard always runs where a human can answer — first contact happens in a terminal. An install invoked from inside a harness agent session inherits the same TTY contract; a non-TTY agent run gets the one-sentence refusal, and the agent relays it.
