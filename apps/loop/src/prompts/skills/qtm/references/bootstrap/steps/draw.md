# Draw

After every answer, redraw the whole picture as a mermaid flowchart.

- One node per part: the id is the part page name with `-` written as `_` (name the page from their words), the label is their words in quotes: `check_invoice["check the invoice against the order"]`.
- Edges are their conditions, labeled: `check_invoice -->|"amount matches"| pay`.
- A repeat is an edge back to the earlier node, labeled with when it goes around.
- A stop is its own node, with a short id no other node uses: `stop_ask["stop: ask me"]`.
- No styling, no icons, no subgraphs. Keep their language; ids stay lowercase ASCII.
- Always quote a label; if their words contain a double quote, use a single one inside.

Show only the picture and one question:

> Does this match the job, or is something missing or wrong?
