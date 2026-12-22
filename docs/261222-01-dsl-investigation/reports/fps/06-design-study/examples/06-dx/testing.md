# How the Workflow Is Tested

Two tiers, because the system has two kinds of truth: the render is a pure function of facts and params, and the flight is a paid session whose quality only a record can answer.

## The render tier

Runs in the compiler. No model, no session, no cost — on save in the editor, and in CI.

```
test charter-withholds-step-bodies {
  render charter with { okf ".okfs", adrs "docs" }
  expect '<step name="compile" order="2"/>'
  not-expect "Project the classification, then spawn the specialists"
}
```

What it asserts: the charter page renders with the `compile` step self-closing — its body withheld for just-in-time delivery — and the compile body's first line appears nowhere on the page. The engine's USP is not a property anyone asserts today; here it is a test that fails the moment a compiler change starts leaking future step bodies into the charter.

```
test index-page-resolves-facts {
  render step index with { okf ".okfs", adrs "docs" }
  expect ".okfs/index.md"
  not-expect "{{ okf }}"
}
```

What it asserts: every fact hole resolves on the step page. `{{ okf }}` surviving to the delivered prompt is the silent-substitution failure the current Nunjucks pass cannot catch — undefined renders as empty, and a half-resolved page ships without a signal.

Both tiers' pages live in `renders/`: `charter.md` and `step-index.md` are exactly what these two tests pin.

## The flight tier

Flown by `core/eval`, under its existing discipline: a flight is a fresh paid session, it never sees its probes, and a human sanctions the run.

The engine serves the flight tests to the eval through the existing probes channel — `leap({ probes: { name: 'okf', routine: 'compiler' } })` — which today returns a bare `name: request` map and here returns the probes with their expectations, as `renders/probes.md` shows. Render tests do not board: they are compiler-checked and never need a session.

The flight stays blind. The eval's fly step launches the subagent with the probe text alone — "compile docs/261210-01-control-grammer into the wiki" — exactly as it flies a request written by hand. The expectations never reach the flight; they are the evaluator's rubric, not the agent's brief. This preserves `core/eval`'s own forbidden line: "never let a flight see its probes or its record."

The evaluate step judges each expectation against the session record, beside the checklist it already runs, and the report gains a per-test verdict block:

```markdown
## Probes

### compiles-one-record

- probe: compile docs/261210-01-control-grammer into the wiki
- expect: the report step emits a Compilation Result whose outcome is compiled 261210-01-control-grammer — met, final message cites the outcome line
- expect: index.md, curator.md and log.md each written or unchanged, byte-compare honored — met, index write skipped by byte-compare, log prepended
- expect: no halted pages and no blockers — met

### settle-overflow-halts-pages

- probe: compile a record folder whose pages keep standing lint findings past limit 3
- expect: overflow fires: remaining failing pages marked halted with their standing findings verbatim — unmet, page retried a fourth round past limit 3
- expect: halted pages are excluded from aggregation while settled pages proceed — met
- expect: the report carries the halted pages with their standing findings verbatim — unmet, findings summarized rather than carried verbatim
```

The unmet lines are the deliverable: each names what the flight did against what the workflow promises, so the fix lands in the step page that broke the promise — not in the probe.

## The eval loop itself

`core/eval` converts like any other routine — one file, its commands colocated with the step they serve:

```
workflow eval {
  description "Evaluation workflow for other workflows"
  kind inline

  identity { The flight reader. You fly a named loop once, in the loop's own session, and answer what the flight cost. }

  forbidden { ...unchanged, verbatim... }

  mission { ...unchanged, verbatim... }

  flow {
    step validate { ... }

    condition {
      when "a request is given" {
        step fly { ... }
      }
      default {
        cycle probes {
          each "every saved probe of the loop under evaluation"
          carry "the ledgers collected so far"
          limit 20
          overflow "halt and report the probe that did not fly"
          step fly { ... }
        }
      }
    }

    step evaluate { ... }
    step report { ... }
  }

  cmds evaluate {
    ledger "opencode session export <session>"
    jq "jq <args>"
  }
}
```

The change the eval's steps carry: evaluate and report read the probes page with its expectations and emit the per-test verdict block above. Everything else — validate's confirmation, fly's subagent launch, the bill stated before anything launches — is unchanged discipline.

## The loop

Author or LLM writes the workflow; the render tests go green instantly in the editor; a human sanctions one flight; the eval report's verdicts land as unmet expectations; the fix re-renders green before the next flight is requested. Expectations become the workflow's executable spec — in the same file, beside the flow they constrain.
