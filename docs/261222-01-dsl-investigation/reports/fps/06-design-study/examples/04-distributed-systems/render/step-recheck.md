Served by: `leap({ name: 'okf', routine: 'compiler', step: 'recheck' })` — mid-flight, inside the settle cycle.

<load step="recheck" loop="okf/compiler" at="settle/default">
One step of the compiler loop, inside the settle cycle.
Deliver this step completely before loading anything further.
</load>

<cycle name="settle" limit="3">
until: every changed page passes lint with empty findings — the linter owns closure
carry: per changed page: its lint session, standing findings, owning distiller session, and Index Delta
resume: at route — process only pages with standing findings; recheck resumes their existing lint sessions
overflow: mark any remaining failing page halted, carry its standing findings verbatim for the report, exclude it from aggregation, and proceed with settled pages
</cycle>

For each fixed page, resume its existing lint session with `okf/lint on <page path>`.
