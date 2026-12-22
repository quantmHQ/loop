<context workflow="okf/compiler" step="report">
  Compiles one record folder into the wiki.
  Step 9 of 9 — after `log`; the final step.
  The charter page holds the mission, the forbidden list, and the flow.
  Params: `folder` (required) = docs/261218-01-workflow-audit.
</context>

Report:

```markdown
**Compilation Result**

- Outcome: compiled [record folder slug]
- Artifacts: domain pages [list, or "none"]; concept pages [list, or "none"]; specs [list, or "none"]; index, curator, log — each written or unchanged
- Evolution rows appended: [count]
- Contradictions flagged: [count] — [one line each, or "none"]
- Halted pages: [page — standing findings verbatim, or "none"]
- Blockers: [list, or "none"]
```

Take pages, Evolution rows and contradictions from the specialist reports. Halted pages and their findings come verbatim from the settle overflow.
