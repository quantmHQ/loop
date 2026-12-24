# worked example — the review module

The `.qtm` translation of the control grammar's unified example (`docs/261210-01-control-grammer/01-spec.md`), and nothing else: the same steps, the same condition forms, the same cycle levers, the same bodies, byte for byte.

| File          | What it is                                                                                         |
| ------------- | -------------------------------------------------------------------------------------------------- |
| `review.qtm`  | the single-file module                                                                             |
| `review/`     | the same module as a directory of `*.qtm` files — definitions at module level, placed by `include` |
| `module.md`   | the installed-tree layout and the sibling rules                                                    |
| `tooling.md`  | editor and CLI transcripts: outline, check, hover, rename, fmt, and five injected defects          |
| `compiled.md` | `qtm compile --preview` output: charter prompt, JIT step prompt, launch metadata                   |

The two module forms are equivalent — one symbol table, one compiled output. A real workflows tree holds one of the two; both are shown side by side to demonstrate the identity.

## Fidelity

- Control map, levers, and prompt bodies: verbatim from the unified example.
- DSL additions the XML could not carry: labels on `condition` and `when` (`triage`, `docs-only`, `unreadable`, `remediate`) — every declaration is named in the flat symbol table; and the workflow boundary (`kind`, `description`) required for launch metadata.
- No `persona`/`forbidden`/`objective` blocks: the unified example declares none. The clean `qtm check` run in `tooling.md` therefore shows the three incompleteness warnings — the diagnostics doing their job on an honest fragment.
- `spawn` and `param`/`match` are not exercised: the unified example contains neither. Their grammar appears in `06-dx.md`.
