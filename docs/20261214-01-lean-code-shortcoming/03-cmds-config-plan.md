---
title: 'cmds — execution plan'
description: 'leap({cmds}) lands as schema, resolver, shipped cmds.toml, one-line OS weapon, leaned one-test branch — verified by build and codemode leap'
---

# cmds — execution plan

## Outcome

`leap({ cmds: { name, routine?, step } })` returns one step's commands — resolved `project ?? machine ?? bundled`, easy exit, flattened. The cockpit carries the one-line weapon. lean/code ships its default `cmds.toml` and consumes it without inline mechanics. Unit tests cover the deterministic resolver only; verification is build plus codemode leap. No test flight.

## Rulings

- Boundary: resolution is `project[step] ?? machine[step] ?? bundled[step] ?? []` — first declaring root wins; no merge, no cross-level fallback.
- Boundary: the OS teaches purpose and signal only — no call syntax; the MCP schema's `.describe()` fields carry the form.
- Boundary: usage text lives on the page; the weapon never duplicates it.
- Choice: empty result returns the literal `no_commands` — success, no `isError`.
- Choice: toml ships; yaml stays unshipped until asked.

## Changes

Land in this order: `schemas.ts` → `leap.ts` → tests → `cmds.toml` → `weapons.njk` → `one-test.md` → verification.

### `apps/loop/src/tools/loop/schemas.ts`

Add `CMDS_SCHEMA` and extend the union:

```ts
export const CMDS_SCHEMA = z
  .object({
    cmds: z
      .object({
        name: SLUG_SCHEMA.describe('Workflow name'),
        routine: SLUG_SCHEMA.optional().describe('Routine within the workflow'),
        step: SLUG_SCHEMA.describe('Step whose commands to return'),
      })
      .strict(),
  })
  .strict();

export const LEAP_SCHEMA = z.union([WORKFLOW_SCHEMA, AT_SCHEMA, CMDS_SCHEMA]);
```

`LOOPS_OUTPUT_SCHEMA` untouched — the widened union is harmless there. The `.describe()` strings are the form's only teaching.

### `apps/loop/src/tools/loop/leap.ts`

Resolver for the `cmds` branch:

- Seek strict: `routine` present → `workflows/{name}/{routine}/cmds` only; absent → `workflows/{name}/cmds`.
- Walk `roots()` in precedence order; parse each root's file with `smol-toml`; exit at the first root whose parse declares `[step]`.
- Return: the step's table flattened — one `command-name: command` line per command, only that step's table.
- Empty: `no_commands`, success, no `isError`.
- Malformed toml on a root: warn, skip that root, continue the chain — the `config.ts` pattern; never throw on a bad file.
- Non-string command values: warn, skip the entry.
- The resolver carries no purpose vocabulary — no "test", "lint", "pass" anywhere in it.

### `apps/loop/src/prompts/workflows/lean/code/cmds.toml`

```toml
[one-test]
pass = "pnpm exec nx test loop"
typecheck = "pnpm exec nx run-many -t build"
```

### `apps/loop/src/prompts/_os/weapons.njk`

Insert one weapon after `leap`:

```njk
  <weapon name="cmds">The step's power-ups — commands. The step tells you when it needs them.</weapon>
```

Composition propagates it to the flywheel agents and the served qtm cockpit. Edit no copies — `.agents/skills/qtm/` is an install artifact.

### `apps/loop/src/prompts/workflows/lean/code/steps/one-test.md`

Replace the `{% elif kind == 'deterministic' %}` branch:

```markdown
{% elif kind == 'deterministic' %}
## objective

The commands run green, and a test exists that fails when the new logic breaks.

Load the step's commands — the cmds power-up. Run every command; each must pass. No commands returned: the assert-based self-check runs alone. The test's case is the use case the change adds or the edge case the change fixes: its input and expected result come from that case. One good test, not coverage.
```

`eval` and `else` branches stay byte-identical.

### Unit tests — deterministic layer only

`schemas.spec.ts`: `CMDS_SCHEMA` parses `{ cmds: { name, step } }` and `{ cmds: { name, routine, step } }`; rejects bad slugs, extra keys, missing `step`; `LEAP_SCHEMA` matches the cmds, workflow, and `at` forms exclusively.

`leap.spec.ts`: the priority walk — easy exit, no merge, nearer root's table wins when two roots declare the step · flatten shape, nothing leaks beyond the requested step's table · `no_commands` literal, no `isError`, on missing file or undeclared step · malformed root warn + skip, chain continues · routine-strict seek, no workflow-level fallback · non-string values skipped with a warning.

## Verification — build plus codemode leap, no flight

1. `pnpm exec nx test loop` — green.
2. `pnpm exec nx build loop` — tsc clean; the bundle ships `cmds.toml`, the weapon, the page.
3. Leap via Code Mode against the built artifact: `{ cmds: { name: 'lean', routine: 'code', step: 'one-test' } }` returns `pass: pnpm exec nx test loop` and `typecheck: pnpm exec nx run-many -t build`; a bogus step returns `no_commands`.
4. Render the qtm cockpit (`skills/qtm/references/inline.md` through the engine env) — the one-line `cmds` weapon present, proving `_os/` composition.
5. The session's live MCP server registers schemas at spawn — the cmds variant verifies against the built artifact, not the session's server process.

## Success criteria

1. An adopting repo drops its own `cmds.toml` at `.agents/quantm/workflows/lean/code/` — the next flight runs theirs, no page edited.
2. No override — the shipped default runs; a red command blocks the close.
3. Absence is safe — `no_commands`, the self-check runs alone, non-trivial logic still cannot close untested.
4. A fresh worker suffices on OS + schema — the page carries zero call syntax.
5. The surface stays generic — the resolver knows no purpose; a `serve` command works identically.
6. Quantm dogfoods — lean/code on this repo resolves the shipped table and runs its own gate.
