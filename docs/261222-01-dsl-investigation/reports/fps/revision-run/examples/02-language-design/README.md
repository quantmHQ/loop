# Worked example — okf/compiler in the proposed format

The workflow `.agents/quantm/workflows/okf/compiler/` (one charter, six step pages, one routine folder) transcribed into the proposed one-file source format, with the prompts it renders to. Argument and grammar rules live in `../02-language-design.md`; this tree is the artifact to reason with.

## Files

| File                                  | What it is                                                                |
| ------------------------------------- | ------------------------------------------------------------------------- |
| `okf/compiler.qtm`                    | the whole workflow as one source document                                 |
| `rendered/charter.md`                 | what `leap name=okf routine=compiler` delivers                            |
| `rendered/step-compile.md`            | what `leap name=okf routine=compiler step=compile` delivers               |
| `rendered/step-compile-standalone.md` | the new delivery mode: the same step flown without the charter in context |

## Reading the source

`okf/compiler.qtm` is markdown in three strata:

- YAML frontmatter — the declarations: `description`, `params`. This workflow declares one required param, `folder`, which today exists only as prose ("The work item is the record folder path").
- Prose sections — `## identity`, `## forbidden`, `## mission`, open names, rendered as XML markers of the same name.
- One ` ```qtm ` fence — the closed flow grammar, holding every node, every lever, and the two inline bodies.

The bodies: `classify` and `aggregate` (and `route`, `check`, `recheck` inside the settle cycle) carry their instructions in the fence — these are today's `inline="true"` steps, charter-visible. `compile`, `reroute`, `index`, `curator`, `log`, `report` are bare node lines bound to `## step <name>` sections below — today's dynamic steps, delivered one at a time. Location is the lever: body in the fence renders into the charter; body in a section renders only on the step leap.

There is no `order` anywhere in the source. Document order is sequence; the compiler emits ordinals into the render (classify 1 … report 9).

The `call okf/classify with folder` line on `classify` is a declaration for the tools — the engine validates the callee resolves, a designer draws the edge, go-to-definition jumps. It renders to nothing: the prose sentence already carries the commission instruction for the flying agent, and the render stays byte-close to what the corpus flies today.

## Reading the renders

`rendered/charter.md` differs from the current `charter.njk` render in exactly two ways:

- the added `<params>` block — the engine stops being blind to its own call contract, and the agent sees the names the charter asks for;
- the `identity` prose now sits inside `<identity>` markers — the uniform section-to-marker rule; the delimiters are arbitrary markers, and uniformity wins.

Everything else is the shape the corpus flies today: `<workflow>` block, computed `order`, inline bodies in place, dynamic steps self-closing, block-form lever values (the cycle's `until`, `carry`, `resume`, `overflow`) joined into single-line attributes. Comments in the fence do not render.

`rendered/step-compile.md` is the `## step compile` section body with `{{ okf }}` interpolated to `.okfs` (the fact value used for this example; the live value comes from the server context). It is byte-identical to what `steps/compile.njk` renders today — the JIT property is preserved: the charter elided this body, the step leap delivers it.

`rendered/step-compile-standalone.md` is the new capability. Today, a cold `leap` of a step page returns prose that presupposes the charter ("the specialist reports", the settle cycle, the carry) — the `step.md` discipline exists because the engine cannot make a step self-contained. The standalone render prefixes the body with a synthesized frame: the workflow one-liner, the step's position and neighbors, the params contract, and the run-one-step-stop rule. A step inside a cycle would additionally carry one line each of its cycle's `carry` and `until` — `route`, `check`, and `recheck` would render with "cycle settle — until every changed page passes lint with empty findings; carry per changed page: its lint session, standing findings, owning distiller session, and Index Delta."

## What search would return

With the source in one closed file, the compiler emits step-granular index entries and `loops` gains step matches:

```json
{
  "matches": [
    {
      "leap": { "name": "okf", "routine": "compiler", "step": "compile" },
      "about": "Project the classification, then spawn the specialists.",
      "kind": "agent"
    }
  ]
}
```

The leap schema already accepts `{name, routine, step}` — the discovery surface is the only missing half, and the one-file source is what makes it buildable.

## Fidelity notes

- The instruction prose is verbatim from the live workflow, including the `<folder>` and `<page path>` placeholders the agent substitutes in flight. Those stay placeholders deliberately: they are agent-side substitution, distinct from engine-side `{{ }}` interpolation.
- `core/workflow`'s `{% if kind %}` pattern does not appear in this example, because `okf/compiler` never needed it. Its transcription is two workflows sharing prose through `use`, or one `extends` edge — the report's static-variation rule.
- `okf/compiler` has no `cmds` or `probes` today; the example therefore shows neither. The forms are in the report: `cmd` levers on the step node, `probes:` in frontmatter.
