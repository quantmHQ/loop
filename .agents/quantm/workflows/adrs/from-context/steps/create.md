<frame>
The draft is approved.
</frame>

<objective>
The document filed on its record.
</objective>

<workflow>
  <step name="ask" order="1" inline="true">Ask: new ADR or existing one.</step>
  <condition order="2">
    <when guard="the ADR is existing">
      <step name="existing" order="1" inline="true">Find the record with `docs` `search`. Claim a new document in it: `docs` `next` with the record. Write the approved draft onto it.</step>
    </when>
    <default>
      <step name="new" order="1" inline="true">Claim the ADR: `docs` `next` without a record. Claim the document: `docs` `next` with that record. Write the approved draft onto it.</step>
    </default>
  </condition>
</workflow>
