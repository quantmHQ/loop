<frame>
The session is the only source. The lens is named in the request.
</frame>

<objective>
The lens requirement understood and its template taken, or the missing-format flag carried.
</objective>

<workflow>
  <step name="audience" order="1" inline="true">Identify the audience and the purpose the document exists to serve. Keep it internal.</step>
  <condition order="2">
    <when guard="the lens provides a template">
      <step name="template" order="1" inline="true">Understand the lens requirement. Take the template it provides.</step>
    </when>
    <default>
      <step name="no-format" order="1" inline="true">Carry: no format found.</step>
    </default>
  </condition>
</workflow>
