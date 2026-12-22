---
title: Worked example — okf/compiler in the flow language
description: The compiler routine translated to a single charter.qtm source, with a compiled delivery snapshot and the distill parametric companion.
---

# Worked example: okf/compiler

`okf/compiler/charter.qtm` is the source translation of `.agents/quantm/workflows/okf/compiler/` — the charter and six step pages folded into one file. Step bodies are verbatim from the live corpus; only the declarations (`frame`, `summary`) are new.

`okf/compiler/compiled/` is a snapshot of what the engine would deliver per leap, compiled with facts `okf=.okfs` and `adrs=docs`. Read it next to the source to see the erasure: page-delivered step bodies stripped to self-closing nodes, `summary` and `frame` gone, inline bodies and the settle cycle verbatim. In the product this snapshot is never committed — derived content is build output; here it is the evidence.

`okf/distill/charter.qtm` is the parametric companion: the corpus's hardest charter — three charters in one template, lens-varying prose, hand-written error branches — translated with variants. All six step pages fold in the same way and are included in full. The hand-written error branches are deleted; the engine's derived param requirements replace them.
