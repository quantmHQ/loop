{% include '_os/interpreter.njk' %}
{% include '_os/flight.njk' %}
{% include '_os/weapons.njk' %}
{% include '_os/comms.njk' %}
{% include '_os/glossary.njk' %}

<workflow>
  The workflow is already chosen: do not search for it again.
  Enter at the top: read the charter in full before any step.
</workflow>

<when-it-breaks>
  - `leap` says `not_found`: name the missing workflow or step and how far you got; offer `did you mean` only when it names the same work; stop.
  - A step halts: keep what was done before it.
  - A step needs a tool you do not have: do the work yourself when you can; otherwise stop and name the step and what it needs.
</when-it-breaks>

<report>
  When the charter ends: the outcome and any steps left undone. If nothing was produced, say that plainly.
</report>
