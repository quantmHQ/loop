# tooling transcripts

Every command below is the same front end: parse, symbol table, invariants. The squiggle in the editor is the last output of this page.

## The outline is the control map

```text
$ qtm outline review.qtm
workflow review                    inline
├─ step ingest                     order 1    jit
├─ condition triage                order 2    selecting
│  ├─ when docs-only                          guard: the diff only touches documentation
│  │  └─ step lint-docs            order 1    inline, halt
│  └─ default
│     └─ step index-targets        order 1    jit
├─ cycle audit-files               order 3    each/until/carry, limit 20, overflow
│  ├─ step inspect-file            order 1    jit
│  ├─ condition unreadable         order 2    guard: the current file cannot be parsed or lacks required context
│  │  └─ step escalate-unreadable  order 1    inline, halt
│  └─ step record-finding          order 3    inline
├─ condition remediate             order 4    guard: findings exist in the carry
│  └─ step draft-remediation       order 1    jit
└─ step publish                    order 5    inline
```

One glance, one file, the whole flow — the document-symbol request in the editor returns exactly this tree.

## Check: clean, honestly warned

```text
$ qtm check review.qtm
review.qtm:1:1   warn QTM401  workflow declares no persona block
review.qtm:1:1   warn QTM402  workflow declares no forbidden block
review.qtm:1:1   warn QTM403  workflow declares no objective block
review.qtm: 0 errors, 3 warnings
```

The unified example declares no blocks, so the fragment compiles with three incompleteness warnings. The directory form answers the same, anchored at the workflow declaration:

```text
$ qtm check review/
review/flow.qtm:1:1   warn QTM401  workflow declares no persona block
review/flow.qtm:1:1   warn QTM402  workflow declares no forbidden block
review/flow.qtm:1:1   warn QTM403  workflow declares no objective block
review/: 0 errors, 3 warnings
```

Identical diagnostics — the two module forms are one module.

## Hover: the declaration and its compiled effect

Hovering `include "audit-files"` in `review/flow.qtm`:

```markdown
cycle audit-files — review/audit.qtm:5:1
each: every code file in the diff
until: a blocking defect is confirmed
carry: accumulated findings across files
limit: 20
overflow: escalate remaining unreviewed files to human reviewer
inner: step inspect-file (jit) · condition unreadable (guard) · step record-finding (inline)
compiled: <cycle> block at charter order 3 — placed by include at review/flow.qtm:12:3
```

Hovering a JIT step, `step "inspect-file"`:

```markdown
step inspect-file — review/audit.qtm:12:3
order: 1 (within cycle audit-files)
inline: omitted — body compiles to the JIT step prompt, served at step entry
```

## Completion: levers per kind, names from the table

- After `condition "` — the symbol table's unused names, plus a snippet for the two forms.
- After `condition "x" {` — `order`, `guard`, `match`, `when`, `default`; picking `guard` suppresses `when`/`default` in the next round (the forms never mix).
- After `include "` — module-level declarations not yet placed: `ingest`, `triage`, `audit-files`, `remediate`, `publish`.
- Inside a heredoc body — nothing. Prose is prose.

## Rename: name is identity, order is placement

```text
$ qtm rename cycle audit-files audit-each-file review/
review/audit.qtm:5:1    cycle "audit-files"     → cycle "audit-each-file"
review/flow.qtm:12:3    include "audit-files"   → include "audit-each-file"
2 files, 2 edits — 0 diagnostics after rename
```

No renumbering, no body edits; the include reference updates because references resolve through the flat symbol table. The same operation through the editor's rename request.

## Format: identity on a clean module

```text
$ qtm fmt review.qtm
review.qtm: already canonical
$ qtm fmt --check review/
review/flow.qtm: already canonical
review/base.qtm: already canonical
review/triage.qtm: already canonical
review/audit.qtm: already canonical
```

## Defects: what the squiggles say

Five injections into the directory form, each with the check output. Positions are `file:line:col`.

### A duplicate symbol, across files

A second `step "ingest"` pasted at the end of `review/audit.qtm` (40 lines, so the paste lands at line 42):

```text
$ qtm check review/
review/audit.qtm:42:1   error QTM101  duplicate symbol: step "ingest" — first declared at review/base.qtm:5:1
review/: 1 error, 3 warnings
```

Both spans in one message; the editor squiggles both declarations.

### A cycle nested through an include

`review/flow.qtm` edited — the audit wrapped in a new cycle:

```hcl
cycle "sweep" {
  order = 3
  include "audit-files" { order = 1 }
}
```

```text
$ qtm check review/
review/flow.qtm:15:3   error QTM201  cycle "audit-files" nests within cycle "sweep" — cycles must not nest, directly or through a condition (cycle "sweep" declared at review/flow.qtm:13:1)
review/: 1 error, 3 warnings
```

Includes resolve before the nesting check: placement composition is still the control grammar.

### A form mix on a condition

A `when` block added to the guarding condition `remediate` in `review/triage.qtm`:

```text
$ qtm check review/
review/triage.qtm:29:1   error QTM202  condition "remediate" declares a guard and holds when/default — guarding conditions hold steps directly; remove guard, or convert to selecting form
review/: 1 error, 3 warnings
```

The editor offers the conversion as a quickfix.

### A typo'd include

```text
$ qtm check review/
review/flow.qtm:12:3   error QTM102  include "audit-fles" matches no declaration — nearest: "audit-files"
review/: 1 error, 3 warnings
```

Nearest-match suggestions come from the symbol table — the same index completion draws from.

### An unplaced declaration

A `step "archive-log"` defined at the end of `review/base.qtm` (16 lines, so the declaration lands at line 18), never included:

```text
$ qtm check review/
review/base.qtm:18:1   warn QTM404  step "archive-log" is declared but never placed — include it, or move it to a _-prefixed library module
review/: 0 errors, 4 warnings
```
