<objective>
The format written on the claimed number; the document name handed back.
</objective>

<method>
  <condition guard="no adr or claim present" order="1">
    <step name="claim" order="1">Claim the document with docs { next }.</step>
  </condition>

  <step name="krisp" order="2" inline="true">Load the krisp skill.</step>
  <step name="write" order="3" inline="true">Write the document on the claimed number. Hand back the document name.</step>
</method>
