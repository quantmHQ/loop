# 05-maintainability — worked example

`okf/compiler` translated into the proposed `.qtm` source format, with the compiler's output beside it.

## Layout

- `okf/compiler/charter.qtm` — the whole routine in one source file: frontmatter, prose, the control tree, and the six dynamic step payloads as `<page>` blocks. The step bodies are the incumbent `steps/*.njk` texts as written; `{{ okf }}` stays in place and is substituted at serve time from the connection's facts, exactly as today.
- `okf/compiler/compiled/charter.md` — the compiled charter page.
- `okf/compiler/compiled/steps/*.md` — the compiled step pages, one per dynamic step, each carrying `name`/`loop`/`about` frontmatter.

## What to verify by reading

- Locality: the tree and every step payload sit in one file. `<step name="compile" order="2"/>` and the page it binds are adjacent, not a directory apart.
- Search: the compiled step pages carry frontmatter — the artifact the `loops` frontmatter gate needs to index steps. `leap` strips frontmatter at delivery, so the flying agent's page is unchanged.
- Unchanged delivery: `compiled/charter.md` is byte-identical to the incumbent `.agents/quantm/workflows/okf/compiler/charter.njk`; each `compiled/steps/<name>.md` is the incumbent `steps/<name>.njk` plus frontmatter. The agent-visible text is the same on both sides.

The settle cycle, the guarding and selecting conditions, `halt`, `limit`, `overflow`, `resume` — every construct in the control grammar — carry into the source unchanged; the grammar was already right for its consumer.
