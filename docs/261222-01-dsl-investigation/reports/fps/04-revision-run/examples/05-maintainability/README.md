# Worked example — okf/compiler in the proposed format

This directory carries one routine of the live corpus, `okf/compiler`, converted to the routine document proposed in `../05-maintainability.md`, together with the prompts it renders to. No engine code exists for the format yet; these files are the design artifact to reason with.

| File                      | What it is                                                                                                                                           |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `compiler.qtm`            | the whole routine: frontmatter contract, charter sections, the flow fence, and the six dynamic step bodies — one file where today's corpus has eight |
| `renders/charter.md`      | the output of `leap({ name: 'okf', routine: 'compiler' })`                                                                                           |
| `renders/step-compile.md` | the output of `leap({ name: 'okf', routine: 'compiler', step: 'compile' })`, facts substituted                                                       |
| `renders/step-index.md`   | the output of the `index` step leap, facts substituted                                                                                               |

At its installed location this file would be `.agents/quantm/workflows/okf/compiler.qtm`; the path is the identity, and the leap calls above resolve exactly as they do today.

## What to check against the sources

- The flow XML is verbatim from `.agents/quantm/workflows/okf/compiler/charter.njk` — every construct, lever, guard, and inline body unchanged.
- The step bodies are verbatim from `okf/compiler/steps/*.njk`, with `{{ okf }}` substituted to `.okfs` in the renders, as today's Nunjucks render would.
- The charter render carries no step body — just-in-time delivery holds. The six `## step` sections exist in the `.qtm` and are stripped from the charter render; each surfaces only on its own step leap.
- The prose commands (`okf/classify on <folder>`, `okf/distill ... lens: domain`) stay prose inside the bodies; their declarations ride in the frontmatter `commissions` list, which the engine validates and the designer draws.

## What this routine does not exercise

`okf/compiler` takes no params, declares no commands, and saves no probes. Its frontmatter therefore shows only `description` and `commissions`. The format's param, command, and probe declarations — with the distill and lint routines that exercise them — are specified with snippets in `../05-maintainability.md`.

## The hover story

Hovering `<step name="compile" order="2"/>` in the flow fence renders `## step compile` through the same renderer the engine uses: the result is `renders/step-compile.md`. Hovering `<step name="index" order="6"/>` yields `renders/step-index.md`. The prompt the designer sees while editing is byte-identical to the prompt the agent receives in flight — that is the DX the revision asks for.
