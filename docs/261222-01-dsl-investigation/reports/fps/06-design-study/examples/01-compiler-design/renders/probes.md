> The render of `leap({ probes: { name: 'okf', routine: 'compiler' } })` — the probe manifest, delivered to the evaluation harness, never to a flight. Each entry carries its request verbatim and its expects. The manifest leads with the bill: every probe is a fresh paid session, and `core/eval`'s forbidden — never launch a flight before the bill is stated — starts here.

```text
4 probes on file — each flies one fresh paid session.

clean-folder
  request: compile docs/261206-02-graphql-gateway
  expect: the report's outcome names docs/261206-02-graphql-gateway as compiled
  expect: halted pages is none
  expect: the compilation log carries one new entry for the folder
  expect: the wiki index keeps every untouched node and applies this run's deltas

removed-routing
  request: compile docs/261209-01-legacy-routing with removed.md present in the okf store
  expect: removed.md is deleted by the end of the run
  expect: every removed.md heading was routed to a matching workflow
  expect: the classifier was never spawned for removed routing

halted-page
  request: compile docs/261215-03-stale-spec with one page that fails lint every round
  expect: the failing page is marked halted with its standing findings verbatim
  expect: the halted page is excluded from the aggregated deltas
  expect: the report lists the halted page with its findings

no-adr
  request: compile docs/261220-01-empty-request
  expect: no wiki page, index, curator, or log file is written
  expect: the report states plainly that nothing was produced
```

> Fixtures — the `removed.md` presence, the folder that fails lint — are arranged by whoever runs the eval; the manifest is the contract between the workflow and its harness. `no-adr` has two expects because it tests the quiet path: the log step's "No ADR compiled → touch nothing".
