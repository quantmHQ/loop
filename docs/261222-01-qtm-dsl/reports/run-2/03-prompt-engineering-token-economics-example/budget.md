# The unified example, priced

Token estimates use word count × 1.3, rounded, tags and attributes included at a flat ~90 for map structure. The point is the ledger and the ratios, not tokenizer precision.

## What was authored

The unified example is unnamed, so the module needs identity. Five additions, everything else verbatim from `01-spec.md`:

| Addition             | Value                                   | Why it is forced                                                                  |
| -------------------- | --------------------------------------- | --------------------------------------------------------------------------------- |
| workflow label       | `review`                                | a module declaration requires a label equal to the leaf name                      |
| description          | one line                                | launch metadata needs a routing handle; compressed from the example's own steps   |
| condition labels × 3 | `route`, `unreadable`, `findings-exist` | the grammar's example leaves conditions unnamed; the symbol table requires labels |

No persona, forbidden, objective, blocks, uses, params, imports, or spawn — the unified example carries none, so those slots compile empty (`compiled/launch.json` shows the default `kind: agent`; the charter's slot lines are absent).

## The ledger

| Line item                       | Source                              | Delivered at               | Class      | Est. tokens |
| ------------------------------- | ----------------------------------- | -------------------------- | ---------- | ----------- |
| description                     | workflow                            | launch.json                | per-search | 21          |
| ingest body                     | `step "ingest"`                     | steps/ingest.md            | per-entry  | 8           |
| index-targets body              | `step "index-targets"`              | steps/index-targets.md     | per-entry  | 8           |
| inspect-file body               | `step "inspect-file"`               | steps/inspect-file.md      | per-entry  | 9           |
| draft-remediation body          | `step "draft-remediation"`          | steps/draft-remediation.md | per-entry  | 7           |
| lint-docs body                  | `step "lint-docs" inline`           | charter map                | per-turn   | 16          |
| escalate-unreadable body        | `step "escalate-unreadable" inline` | charter map                | per-turn   | 11          |
| record-finding body             | `step "record-finding" inline`      | charter map                | per-turn   | 18          |
| publish body                    | `step "publish" inline`             | charter map                | per-turn   | 13          |
| when guard + 2 condition guards | condition forms                     | charter map                | per-turn   | 28          |
| 2 halt reasons                  | steps                               | charter map                | per-turn   | 16          |
| each, until, carry, overflow    | cycle                               | charter map                | per-turn   | 28          |
| limit 20                        | cycle                               | charter map                | per-turn   | 3           |
| names, derived orders, tags     | structure                           | charter map                | per-turn   | ~90         |
| imports, blocks, params         | none declared                       | —                          | never      | 0           |

Totals: charter ≈ 220 tokens per turn; JIT pages ≈ 32 tokens plus leap overhead at each of 4 entries; launch metadata ≈ 21 router tokens.

## The dead line item, removed

The XML original delivers all eight bodies in the charter; the runtime discards the four non-inline ones at execution. That is 31 tokens of dead prose re-paid as input on every subsequent turn.

| Charter surface                   | Per turn                  | Over a 30-turn flight |
| --------------------------------- | ------------------------- | --------------------- |
| XML original (map + all 8 bodies) | ≈ 250                     | ≈ 7,500 input tokens  |
| Compiled (map + 4 inline bodies)  | ≈ 220                     | ≈ 6,600 input tokens  |
| Dead — deleted                    | ≈ 31 (12% of the charter) | ≈ 930 input tokens    |

The absolute saving is modest at one-line bodies. It scales linearly with body size: 300-word discarded bodies would cost ≈ 390 dead tokens per turn, ≈ 12k over the same flight — and dead prose in front of the flight is not just cost, it is the grammar's own failure mode ("chatty body overriding dynamic prompt").

## The JIT premium

Four JIT entries at L ≈ 75 (tool-call emission plus response wrapper) ≈ 300 one-time tokens, plus the 32 body tokens occupied from entry. The premium buys: instructions absent from the charter until their turn, fresh at the moment of use, and costing zero on paths not taken.

## The inline arithmetic, applied

B × k versus L (N ≈ 20 turns, L ≈ 75). The grammar's inline choices, priced:

| Step                | B   | k (approx.) | Arithmetic says                                                                    | Grammar chose                                                                                                                                         |
| ------------------- | --- | ----------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| ingest              | 8   | 1           | inline (8×1 = 8 < 75)                                                              | JIT — its body is a discarded summary in the XML world; the real dynamic page is longer, and the DSL body is the instruction, so the choice re-prices |
| record-finding      | 18  | 8           | JIT (144 > 75), marginal                                                           | inline — defensible: every-round re-entry makes re-leap friction the bigger risk                                                                      |
| publish             | 13  | 18          | JIT (234 > 75)                                                                     | inline — prices wrap-up latency and focus above input tokens                                                                                          |
| lint-docs           | 16  | branch      | JIT — inline pays 16×20 = 320 even on code-only diffs where the branch never fires | inline                                                                                                                                                |
| escalate-unreadable | 11  | branch      | JIT — 220 paid every turn for a rarely-taken emergency path                        | inline                                                                                                                                                |

The two branch steps are the clearest disagreement: inline bodies inside conditions are the worst-priced line item in the example — paid every turn of every flight, used only when the guard holds. JIT costs zero when the path is not taken and L + B × (N − k) when it is.

The design's stance: the lever stays the author's; the arithmetic is now visible at authoring time (LSP hover prices each step). The unified example's choices read as pricing leap latency and always-visible behavior above input tokens — a defensible trade, now a priced one.

## The cycle and the carry

inspect-file's JIT page loads at first entry and should not reload per round: the round mechanics live in the map's cycle levers (each, until, carry, limit, overflow), delivered once. The eval design's friction signal — repeated leaps of the same page — is the failure this pricing makes visible.

The carry is state, not prompt: "accumulated findings across files" occupies context and grows with findings across up to 20 rounds. `limit` bounds the worst case; `overflow` declares what happens at the bound. The budget line for a cycle is therefore two-part: fixed map tokens per turn, plus unbounded-but-limited carry occupancy growing per round.
