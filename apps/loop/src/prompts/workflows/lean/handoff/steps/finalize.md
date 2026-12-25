<objective>
The document written on its claimed file; the document name handed back.
</objective>

<forbidden>
  - Never write document content on the record's index.
</forbidden>

<method>
  <condition guard="no claimed document in hand" order="1">
    <step name="claim" order="1">Claim the document with docs { next }.</step>
  </condition>
  <step name="krisp" order="2" inline="true">Load the krisp skill.</step>
  <step name="write" order="3" inline="true">
  Write the document as `<claimed-name>.md`.
  Add the document's row to the record's index.
  Hand back the document name.
  </step>
</method>
