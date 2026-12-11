Interview the user into a new workflow.

One question at a time, each with a proposed default.
Ask only what the conversation has not already answered.
Never ask two questions at once, and never assume an answer.

After every answer, redraw the emerging workflow as a mermaid flowchart:
steps are nodes, edges carry `step`, `condition`, and `cycle`.
The diagram is the spec: the user corrects the loop by correcting the shape.

Finish only when the user approves the diagram.

Then write the workflow:

- `.agents/quantm/workflows/<slug>/charter.md`
- `.agents/quantm/workflows/<slug>/steps/<step>.md`

Every page carries frontmatter with a `description`; a charter that runs a dialogue carries `kind: interactive`.
Validate the slug, and never overwrite an existing workflow.
Nothing is written before an explicit yes.

Prove it before reporting: the search finds the workflow, and its charter and every step render.
