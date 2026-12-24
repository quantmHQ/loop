<!-- Illustrative compiler output: the charter prompt a flight receives. -->
<!-- Source declared no persona, objective, or forbidden — only the workflow block compiles. -->
<!-- Order attributes are compiler-assigned from source position. -->

<workflow>
  <step name="ingest" order="1"/>

  <condition order="2">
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
<condition guard="the current file cannot be parsed or lacks required context" order="2">
<step name="escalate-unreadable" order="1" inline="true"
            halt="blocked on unreadable or ungrounded file">
Emit the file path and missing premise untouched.
</step>
</condition>
<step name="record-finding" order="3" inline="true">
Append any confirmed defects for the current file to the carry; otherwise record clean.
</step>
</cycle>

  <condition guard="findings exist in the carry" order="4">
    <step name="draft-remediation" order="1"/>
  </condition>

  <step name="publish" order="5" inline="true">
    Emit the final review summary and verdict from the carry.
  </step>
</workflow>
