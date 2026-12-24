# compiled artifacts

`qtm compile --preview review.qtm` — the preview is the compiler's actual output, not a rendering of one. Read-time compilation; nothing here is committed.

## The charter prompt

The control map the flying session receives at launch. It is the unified example's XML, round-tripped, with exactly two compile-time differences: condition and `when` names ride along as attributes (symbolic addressing for probe coverage and diagnostics), and non-inline bodies are absent — they compile to the JIT prompts below. No `persona`/`forbidden`/`objective` blocks are declared in this module, so the charter carries the map alone; the three QTM4xx warnings in `tooling.md` correspond to the missing sections.

```xml
<workflow>
  <step name="ingest" order="1"/>

  <condition name="triage" order="2">
    <when guard="the diff only touches documentation">
      <step name="lint-docs" order="1" inline="true"
            halt="documentation-only change verified; no code audit required">
        Run the markdown link checker on changed files and emit the report.
      </step>
    </when>
    <default>
      <step name="index-targets" order="1"/>
    </default>
  </condition>

  <cycle name="audit-files" order="3"
         each="every code file in the diff"
         until="a blocking defect is confirmed"
         carry="accumulated findings across files"
         limit="20"
         overflow="escalate remaining unreviewed files to human reviewer">
    <step name="inspect-file" order="1"/>
    <condition name="unreadable" order="2"
               guard="the current file cannot be parsed or lacks required context">
      <step name="escalate-unreadable" order="1" inline="true"
            halt="blocked on unreadable or ungrounded file">
        Emit the file path and missing premise untouched.
      </step>
    </condition>
    <step name="record-finding" order="3" inline="true">
      Append any confirmed defects for the current file to the carry; otherwise record clean.
    </step>
  </cycle>

  <condition name="remediate" order="4" guard="findings exist in the carry">
    <step name="draft-remediation" order="1"/>
  </condition>

  <step name="publish" order="5" inline="true">
    Emit the final review summary and verdict from the carry.
  </step>
</workflow>
```

The blindness contract, visible by diff: every step name appears, no future body does. `ingest`, `index-targets`, `inspect-file`, and `draft-remediation` are empty elements in the charter; their bytes live in the JIT prompts, served at step entry.

## The JIT step prompts

One prompt per `inline = false` step: `ingest`, `index-targets`, `inspect-file`, `draft-remediation`. Shown in full, `inspect-file`:

```markdown
step inspect-file

audit the current file against charter rules
```

The contract is the step symbol plus the body bytes, verbatim. The page's exact rendering — header fields, cycle-context binding at round start — is the interpreter's choice, out of scope here; the compiler guarantees the artifact exists, which deletes the grammar's "missing instructions fail loudly" flight-time failure mode by moving it to compile time.

## The launch metadata

What the MCP layer serves about the module — the search surface and the typed boundary:

```toml
kind = "inline"
description = "review a diff: gather it, triage by surface, audit each code file against charter rules, remediate confirmed findings, publish"
```

No `param` declarations in this module, so no params schema. A module that declares `param "surface" { type = "enum"; values = ["docs", "code"] }` serves a validated enum instead — see `06-dx.md`, "The typed boundary".
