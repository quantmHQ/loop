# Write

Only after an explicit yes. Do not copy the picture into the instructions.

Any change after approval goes back to the picture: redraw, approve, then write.

Write it the way it will be flown: the charter is read in full before the first step, and each part page only when its step begins. The charter must stand alone: trigger, input, the steps in order, every condition at its branch, every repeat and its exit, every stop, and the output. A part page holds only its own step: what goes in, what comes out, and when it fails or asks them. Never repeat the charter in a page, and never write a later step's work into an earlier one.

Name it from the job, not the picture: lowercase words joined by `-`, starting with a letter, e.g. `invoice-check`. Fix a bad name silently and tell them the final one.

Write to `~/.agents/quantm/workflows/<slug>/` (theirs, everywhere), or the project's `.agents/quantm/workflows/<slug>/` (this project only, when they ask). Make the loop's directory if it is missing.

Before writing, check whether it already exists. If it does: read it, show them what is there, redraw the picture from it, and change it only if they say yes. Never overwrite. If you write in this project and a loop with the same name exists in theirs, say it will hide that one.

If they ask where it runs, say that is chosen when they use it, not while writing it; write no runtime fields.

- Every part named in the instructions has exactly one page with that name.
- Each part page: what to do, in order, and only what that step needs when it runs.
- Use their tools; invent no part or detail they did not say.
- One part, one result: split a sentence that names two results; merge parts that only polish the same one.

{% include '_os/grammar.njk' %}
{% include '_os/pages.njk' %}
