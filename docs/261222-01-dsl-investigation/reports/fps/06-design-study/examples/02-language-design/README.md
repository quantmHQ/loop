# okf/compiler in the proposed grammar

A worked example of `02-language-design.md`: the live `okf/compiler` loop — today `charter.njk` plus six `steps/*.njk` files — rewritten as one `.qtm` file, with its renders and its tests.

| File                       | What it is                                                                                                                 |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `compiler.qtm`             | the workflow source — all nine steps verbatim from the live corpus, the settle cycle, both condition forms, and two probes |
| `rendered/charter.md`      | the prompt delivered at `leap({ name: 'okf', routine: 'compiler' })` — dynamic step bodies projected out                   |
| `rendered/step-compile.md` | the prompt delivered at the compile step's leap — just-in-time                                                             |
| `testing.md`               | how this file is checked, matrix-built, and probe-flown through `core/eval`                                                |

How to read the renders: the charter is the source with the `workflow` wrapper, `description`, and probes stripped and the dynamic bodies elided — nothing reformatted, so hovering the step in the source shows exactly these bytes. Substitution runs outside code fences; `{{ okf }}` resolves to the repo's `.okfs` store (shown resolved in `step-compile.md`).

The two probes are new — the live loop has no tests today. They demonstrate the inline testing story, not corpus history.
