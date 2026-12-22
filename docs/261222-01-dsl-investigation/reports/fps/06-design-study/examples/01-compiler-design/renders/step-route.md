> The render of `leap({ name: 'okf', routine: 'compiler', step: 'route', params: { folder: 'docs/261206-02-graphql-gateway' } })`. `route` lives inside the settle cycle's guarding condition — position 4.1. The render re-delivers the cycle contract with the step: `until`, `carry`, `resume`, `limit`, `overflow`. Today that contract lives only in the charter the agent read several steps ago; the re-teach is the point.

```text
<workflow okf/compiler step="route" position="4.1 in settle">

<identity>
You are the knowledge graph compiler, delivering one record folder into the wiki.
The work item is the record folder path.
</identity>

<forbidden>
- Never read a record document or write a wiki page.
- Never edit, summarize, or fill gaps in specialist reports, contracts, or lint findings.
- Never ask the human.
- Never fix, grade, or settle a page yourself.
- Never spawn a fresh lint session for a recheck.
</forbidden>

<mission>
Deliver one record folder into the wiki.
Every changed page must be settled or halted with its findings verbatim.
</mission>

<params>
- folder: docs/261206-02-graphql-gateway
</params>

<cycle settle>
until: every changed page passes lint with empty findings — the linter owns closure
carry: per changed page: its lint session, standing findings, owning distiller session, and Index Delta
resume: at route — process only pages with standing findings; recheck resumes their existing lint sessions
limit: 3
overflow: mark any remaining failing page halted, carry its standing findings verbatim for the report, exclude it from aggregation, and proceed with settled pages
</cycle>

<step route>
For each failing page, resume its owning distiller session with `okf/distill on <page path> mode: fix` and relay its standing findings verbatim.
</step>

</workflow>
```

> The runtime round number and the carry's contents are the flight's working memory; the engine renders the contract, not the state. The guard that gated this step — "any page has standing findings from the prior round" — was judged by the agent mid-flight; the engine never evaluated it and never will.
