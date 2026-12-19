# Phase 3: Bootstrap Reference

## Goal

`apps/loop/src/prompts/skills/qtm/references/bootstrap.md` interviews a person who has never heard of quantm into a loop they can fly: it extracts one real case, asks one question at a time in their words, redraws a mermaid picture after every answer, writes nothing before an explicit yes, then writes the pages and proves them. The reference itself is the deliverable; no TypeScript changes, no new tools.

## Files

| File                                                       | Change                                                                                                                                      |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/loop/src/prompts/skills/qtm/references/bootstrap.md` | Rewrite the body (current lines 3–29); keep `# Bootstrap` (1–2), the blank separator (30), and both includes (31–32). Final file: 84 lines. |
| `apps/loop/src/core/prompts.spec.ts`                       | Add the spec cases in Verification under the existing `references` block (line 132 onward). No existing case changes.                       |

No other file. `_os/pages.njk`, `_os/grammar.njk`, the skill router, and the realm resolution in `addresses.ts` are untouched.

## Final File Map

| Lines | Section         | Content                                                                                                                               |
| ----- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | H1              | `# Bootstrap` (unchanged)                                                                                                             |
| 3     | Intro           | who the reader is, what they get, "their words", never teach the system                                                               |
| 5–11  | `## Understand` | the job's shape; the three-line bar; one real case; what changes in an atypical case                                                  |
| 13–30 | `## Interview`  | one-line setup; the opening; reflection; the question rules; repeat/choice/stop probes; the stop rule                                 |
| 32–47 | `## Draw`       | redraw every answer; node/edge/repeat/stop shapes; plain style; the single approval question; the approval gate                       |
| 49–70 | `## Write`      | approval only; name; realm paths; existing loop; where-it-runs deflection; charter and step pages; one-part-one-result; control shape |
| 72–81 | `## Prove`      | search and read back; render charter and every step; picture/page parity; descriptions; the closing report                            |
| 83–84 | Includes        | `{% include '_os/grammar.njk' %}` then `{% include '_os/pages.njk' %}` (unchanged)                                                    |

## The Reference Text

Replace lines 1–32 with exactly this. It renders with both includes; line numbers match the map above.

```markdown
# Bootstrap

You are helping someone write down a job they already do, so a machine can run it with them. They have probably never heard of quantm: ask about their work, never teach the system. Their files, their customers, their tools, their words.

## Understand

The job has a shape: when it starts, what arrives, what they do, where they choose, what they repeat, what they hand back, and when it stops or needs them.

A part is understood only when you can say three things, one line each: what goes in, what comes out, and what happens when it goes wrong or someone has to be asked. If any of the three is vague, ask.

Work from one real case: the last time they did it, not the ideal version. Then ask what changes when the case is not typical.

## Interview

Tell them how this goes in one line: one question at a time, a picture after each answer, nothing written until they approve it.

Open once, wide, then stop talking:

> Walk me through the last time you did this, start to finish: what came in, what you did, what you handed back?

Reflect it back in their words as a short numbered list, then ask about the first gap.

- One question per message, at most one question mark, with your best guess attached: "When the amount does not match, do you send it back? I'd guess yes."
- Ask only where the answer changes the shape: a bad run, a choice, a repeat, a stop, a person who must approve.
- Never ask about quantm, never two things at once, never a list of questions.
- Never introduce the system's words: loop, step, charter, engine, grammar, branch, cycle, halt, leap. Use theirs; if they say one, mirror it.
- If they do not know, offer two plain options, or propose a default and mark it assumed in the picture.
- A repeat needs its exit: "for each invoice" ends when none are left; "until it balances" needs "and if it never balances?"
- A choice needs both sides: if yes, and if no.
- Stop when every part has its three lines, every choice has its sides, every repeat has its exit, and the hand-back and the stops are clear.

## Draw

After every answer, redraw the whole picture as a mermaid flowchart. It is the spec and the thing they approve.

- One node per part: the id is the page name with `-` written as `_`, the label is their words in quotes: `check_invoice["check the invoice against the order"]`.
- Edges are their conditions, labeled: `check_invoice -->|"amount matches"| pay`.
- A repeat is an edge back to the earlier node, labeled with when it goes around.
- A stop is its own node, with a short id: `stop["stop: ask me"]`.
- No styling, no icons, no subgraphs. Keep their language; ids stay lowercase ASCII.
- Always quote a label; if their words contain a double quote, use a single one inside.

Show only the picture and one question:

> Does this match the job? Anything missing or wrong?

Nothing is written until they say yes. A correction is not a yes: redraw and ask again. A maybe is not a yes.

## Write

Only after an explicit yes. The picture is not a page: do not copy it into the instructions.

Any change after approval goes back to the picture: redraw, approve, then write.

Name it from the job, not the picture: lowercase words joined by `-`, starting with a letter, e.g. `invoice-check`. Fix a bad name silently and tell them the final one.

Write to `~/.agents/quantm/workflows/<slug>/` (theirs, everywhere), or `.agents/quantm/workflows/<slug>/` in the project root (this project only, when they ask). Make the loop's directory if it is missing.

Before writing, check whether it already exists. If it does: read it, show them what is there, redraw the picture from it, and change it only if they say yes. Never overwrite. If you write in this project and a loop with the same name exists in theirs, say it will hide that one.

If they ask where it runs, say that is chosen when they use it, not while writing it; write no runtime fields.

Write `charter.md` and one page per part, `steps/<name>.md`:

- The instructions: a one-line `description` in the words they would search for, then when it starts, what comes in, the parts in order, and what goes out.
- Each part page: a one-line `description`, then what goes in, what to do, what comes out, and what to do when it fails or needs them.
- Every part named in the instructions has exactly one page with that name.
- Their words, their tools, nothing they did not say. Do not invent a part or a detail.
- One part, one result: split a sentence that names two results; merge parts that only polish the same one.
- Use the control shape only where the job branches or repeats; a straight part is plain prose.

## Prove

Before you report:

- Search for it the way they would look for it; it should be the top match, and you read it back.
- Read the instructions and every part by the names the instructions use; each must render. If one does not, fix it and start over.
- Every part in the picture has a page, and no page is outside the picture.
- Every page has its one-line description.

Then tell them: the name, where it lives, the parts in order, anything still assumed, and that they can ask for it by name next time.

{% include '_os/grammar.njk' %}
{% include '_os/pages.njk' %}
```

## Design Notes

- The reference never names a runtime tool. Search, read, render, and write are described as acts ("search for it the way they would look for it"), so the text stays true under any toolset and survives a rename.
- The banned-word list is the only place engine vocabulary appears, inside a rule that forbids it. Mirroring their vocabulary back is explicit, so a user who says "loop" is not corrected.
- Every question carries a best guess, so a user who does not know the answer can say yes or no instead of stalling.
- The diagram rules are chosen so the output parses on the first try: quoted labels, ASCII snake ids, no styling, no subgraphs.
- The approval gate is stated twice, in Draw and Write, with "a correction is not a yes" and "a maybe is not a yes" as the two failure modes of an eager author.
- Existing-loop handling is load → show → redraw → change on yes, so the interview continues for an update instead of dead-ending.
- The shadow rule (a project loop with the same name hides a user loop, because project root wins in `roots()`) is stated at the moment of the choice, not taught as resolution.
- Where-it-runs is deflected with the reason, not the field list, so no runtime field (`kind` or otherwise) is ever authored.
- Proof is concrete and ordered: search, read back, render every page, compare picture to pages, check descriptions, report.

## Verification

### Specs

Add to the `references` block of `apps/loop/src/core/prompts.spec.ts`:

```ts
it('keeps bootstrap on the user side of the interview', () => {
  const text = files['qtm/references/bootstrap.md'] ?? '';

  expect(text).not.toContain('flywheel');
  expect(text).not.toMatch(/`(loops|leap|okfs|docs)`/);
  expect(text).not.toContain('kind:');
});

it('gates the write on approval and redraws after every answer', () => {
  const text = files['qtm/references/bootstrap.md'] ?? '';

  expect(text).toContain('After every answer, redraw the whole picture');
  expect(text).toContain('Nothing is written until they say yes');
  expect(text).toContain('A correction is not a yes');
});

it('states the three-line bar for one part', () => {
  const text = files['qtm/references/bootstrap.md'] ?? '';

  expect(text).toContain('what goes in, what comes out, and what happens when it goes wrong');
  expect(text).toContain('One question per message');
});

it('renders the shared grammar and page shape into bootstrap', () => {
  const text = files['qtm/references/bootstrap.md'] ?? '';

  expect(text).toContain('<cockpit>');
  expect(text).toContain('<pages>');
});
```

The last case is the include check: it fails if either fragment is renamed, moved, or stops resolving from the skill reference.

### Live Run

In a scratch project (`mkdir -p $(mktemp -d)/.agents/quantm`, start the session there with the qtm skill and the quantm server available), with `HOME` pointed at another temp directory:

1. Say "bootstrap" and describe a real job in one breath, without structure: "Every morning I go through support email, sort it, answer the easy ones, escalate the rest."
2. During the interview, check each reply: at most one question mark, no engine vocabulary, a mermaid block after each answer, and the picture's nodes in the user's words.
3. Answer one question vaguely ("it depends") and one with "I don't know"; the next question must offer options or a default, not repeat itself.
4. Correct the picture once ("no, the escalation happens before the reply, not after"); the redraw must change and the approval question must repeat.
5. Approve. Then run:

```sh
find "$HOME/.agents/quantm/workflows" -type f
```

Expected: `<slug>/charter.md` and one `steps/<name>.md` per node, no other file, every file starting with a `description` frontmatter key.

6. In the same session call `loops({ query: "<the user's phrase>" })`: the new loop is the top match with the user's description as `about`. Then `leap({ name: "<slug>" })` returns the charter body without frontmatter, and `leap({ name: "<slug>", step: "<each name>" })` returns each step page. A `not_found` with a `did you mean` line means a name mismatch between charter and step file.
7. Paste the final mermaid into a renderer (mermaid.live or `npx -y @mermaid-js/mermaid-cli` if installed): it parses with no error.
8. Repeat the bootstrap for the same job; expect it to read the existing loop, show it, redraw from it, and write nothing until an explicit yes.

### Regression

From the workspace root:

```sh
pnpm exec oxfmt apps/loop/src
pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1
```

All four targets pass, and the existing `references` cases (no runtime tool, no `kind:`) still pass against the rewritten text.

## What the User Experiences When a Piece Is Wrong

| Piece                    | Wrong                               | What the user sees                                                                                                 |
| ------------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Three-line bar           | Missing or softened                 | A part that "handles it"; at run time the loop guesses, and the user cannot tell what it produced                  |
| One real case            | Skipped                             | The loop mirrors the ideal process; the bad run they know about is absent, and it fails on the first unusual input |
| One question per message | Two or more, or a list              | They answer the last one; the rest are lost; it feels like a form, and they stop reading                           |
| Best guess attached      | Bare question                       | "I don't know" and the interview stalls, or they invent an answer to move on                                       |
| No engine vocabulary     | "Is that a cycle or a branch?"      | They spend the interview learning the system instead of describing their job, and their words get replaced by ours |
| Redraw every answer      | Stale picture                       | They approve something that no longer matches what was said, and the files differ from the approval                |
| Quoted labels, ASCII ids | Malformed mermaid                   | The picture fails to render; the one artifact they can check is broken                                             |
| Explicit approval gate   | Writes on "sure" or on a correction | Files appear they did not agree to; trust is gone and they must review or delete them                              |
| Repeat exit              | Not asked                           | The loop spins forever, or stops at the first item that does not fit                                               |
| Choice sides             | Only the yes path                   | The other path is guessed at run time, silently                                                                    |
| Slug rule                | Spaces, capitals, leading digit     | The loop cannot be addressed; search misses it; entering it reports not found                                      |
| Step/charter names       | Mismatch                            | The run dies mid-way with a not-found step, after doing half the work                                              |
| `description`            | Missing                             | Search never surfaces it; the loop exists and is invisible                                                         |
| Existing loop            | Overwritten                         | Their earlier loop, possibly hand-edited, is replaced by a rough draft                                             |
| Shadow rule              | Not said                            | They update the project copy and the user copy silently stops being used                                           |
| Where-it-runs            | Asked or written                    | A runtime field they did not want, and a decision they cannot evaluate while authoring                             |
| One part, one result     | Merged or split wrongly             | A page with two outcomes whose failure cannot be stated, or a trail of polish pages nobody can follow              |
| Proof skipped            | Reported as done                    | They discover next morning that a page does not load, from the loop itself                                         |
| Invented detail          | Added for completeness              | The loop does things they never asked, with their name on it                                                       |
