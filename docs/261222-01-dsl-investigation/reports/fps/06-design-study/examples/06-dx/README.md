# Worked Example: okf/compiler in .qtm

The live `okf/compiler` workflow — today `charter.njk` plus six step files — as one `.qtm` file, the pages it renders to, and how it is tested. No implementation code; every artifact here is meant to be read and reasoned with.

## Files

| File                      | What it is                                                                               |
| ------------------------- | ---------------------------------------------------------------------------------------- |
| `compiler.qtm`            | the workflow: narrative blocks, the flow, and four inline tests — two render, two flight |
| `renders/charter.md`      | what `leap({ name: 'okf', routine: 'compiler' })` returns                                |
| `renders/step-compile.md` | what `leap({ ..., step: 'compile' })` returns                                            |
| `renders/step-check.md`   | a cycle-scoped step page — `leap({ ..., step: 'check' })`                                |
| `renders/step-index.md`   | what `leap({ ..., step: 'index' })` returns                                              |
| `renders/probes.md`       | what `leap({ probes: { name: 'okf', routine: 'compiler' } })` serves to `core/eval`      |
| `testing.md`              | the two test tiers, the eval integration, and a sample verdict report                    |

## Reading notes

All renders use the workspace facts `okf = ".okfs"` and `adrs = "docs"`. Compare `compiler.qtm` against `renders/` with three things in mind:

- The charter page carries the flow skeleton — names, guards, compiler-assigned orders, inline bodies sealed — and withholds every dynamic step body to its own leap. `charter-withholds-step-bodies` pins exactly this.
- Step pages are the step bodies with facts resolved. The bodies are otherwise verbatim from the live workflow.
- The probes page carries only the flight tests. Render tests never reach `core/eval`; they run in the compiler.

Hover, in the proposed editor, is `renders/` on demand: rest the cursor on any step name in `compiler.qtm` and the corresponding page is what appears, rendered by the same compiler the MCP server hosts.
