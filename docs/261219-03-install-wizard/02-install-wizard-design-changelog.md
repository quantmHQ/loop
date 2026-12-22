# Changelog: the install wizard

`loop --install` no longer takes arguments. Bare `--install` starts a wizard: it states the version and the detected harnesses, asks a multiselect (detected harnesses only, all pre-checked; a single detection skips the question) and a scope select (machine or project), then writes with no confirm. `parse` accepts three shapes only: no arguments serves MCP on stdio, `--install` runs the wizard, anything else throws and prints the shrunken usage line.

The report is a Done panel, not per-file rows: one line per harness naming what was written (`server · skills · agent`), a Workflows row with the file count, a Config row with the path, and the next step (`Restart <names>, then run qtm setup in a project to finish setup.`). Conflicting files are skipped and rendered dim (`differs — resolve with qtm setup`) without flipping the exit code; the code is 1 only when an MCP server entry cannot be written. A non-TTY run prints one sentence and exits 1; Ctrl-C or a deselected-everything submit prints `Cancelled. Nothing written.` and exits 0; the already-installed state replaces the write with an update pointer to `qtm setup`.

## Cost

- New dependency `@clack/prompts` (ESM-only). Loaded through a dynamic import from the CommonJS build; swc emits `require()`, so `require(esm)` support sets the floor: `engines.node` moved from `>=20` to `>=20.19.0`.
- Scripted and CI installs are gone with the flags. Non-TTY means no install; this trade-off is owned in the design record, not a regression.

## Decisions

| Divergence             | Reality                                                                                                                 | Resolution                                                                                                                                                      |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hint copy              | Clack renders its own instruction footer, not the design's `space toggle · a all · enter confirm`                       | Kept the design string as a dim suffix on the prompt message with `showInstructions: false`; key bindings (`space`, `a`, `enter`) verified in clack core source |
| `Action.detail`        | Its only consumers (`preview`, per-file report rows) died with the wizard                                               | Stripped the field and its builder from `plan.ts`; the panel composes its own copy                                                                              |
| Panel row order        | `plan()` emits config before workflows; the design mockup shows Workflows first                                         | Presentation order lives in `report.ts`, plan emission order untouched                                                                                          |
| Unreadable vs conflict | jsonc's lenient parser keeps partially-recoverable server files writable; only fully unparseable files are `unreadable` | Kept the existing plan semantics; verified live that `unreadable` is the only server state that exits 1                                                         |

## Verification

The states were flown against a pseudo-TTY with a scratch `HOME`: fresh install (panel rows in mockup order, exit 0, no `.bak`), already installed, server and workflow conflicts (dim rows, files untouched, exit 0), unreadable server (exit 1, file untouched), non-TTY refusal, nothing detected, and Ctrl-C/EOF cancel. 183 tests green; the new `report.spec.ts` pins the panel contract, including that the report never prints ✓ for a file it did not write.

References: `01-install-wizard-design.md`; `261217-05-saner-configs/12-setup-skill-design` (the `qtm setup` split); `261219-02-claude-skills-served` (why the claude row lists no skills).
