<step workflow="okf/compiler" step="route" order="1" cycle="settle" round="2">
<carry>per changed page: its lint session, standing findings, owning distiller session, and Index Delta</carry>
<resume>at route — process only pages with standing findings; recheck resumes their existing lint sessions</resume>

For each failing page, resume its owning distiller session with `okf/distill on <page path> mode: fix` and relay its standing findings verbatim.
</step>
