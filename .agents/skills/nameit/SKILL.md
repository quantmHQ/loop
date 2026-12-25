---
name: nameit
description: >
  Word choice and semantic naming craft. Load whenever naming, renaming,
  reviewing, or debating names for variables, functions, methods, types,
  modules, files, or concepts — especially when a name feels vague, clunky,
  misleading, or hard to choose. Defers all style and brevity rules to
  local conventions.
---

# Naming

Find the clearest, truest word or phrase for a thing so a reader grasps its exact meaning and behavior without reading its internals.

## Precedence Rule

Local conventions for word count, brevity, abbreviations, casing, prefixes, allowed verbs, or namespaces always win. This skill governs meaning and word choice.

## Core Principles

1. Name what, not how: capture the concept or outcome, not the mechanism behind it.
2. Tell the truth: never hide side effects, mutations, lossy behavior, or narrowed scope.
3. Use the sharpest word available: one exact word over a vague term or stacked qualifiers.
4. Stay consistent: one concept, one term across the domain. Don't drift between near-synonyms (`client` / `customer` / `user`) unless they mark genuinely different things.
5. Respect context: never repeat meaning already supplied by the enclosing scope, owner, or namespace. Let the container carry the noun so members stay crisp.
6. Keep boundaries clean: if no clean name fits, the thing may be doing two unrelated jobs — splitting it usually makes both names obvious.

Common vague words and their sharper replacements:

| Vague          | Sharper                                                        |
| -------------- | -------------------------------------------------------------- |
| `get`          | `read`, `fetch`, `load`, `find`, `derive`, `pop`, `peek`       |
| `change`       | `rename`, `shift`, `replace`, `patch`, `convert`, `normalize`  |
| `remove`       | `delete`, `drop`, `evict`, `purge`, `unlink`, `strip`, `clear` |
| `check`        | `verify`, `validate`, `probe`, `match`, `audit`                |
| `info`, `data` | `payload`, `record`, `summary`, `snapshot`, `meta`, `raw`      |

## Warning Signs

Question a candidate name that:

- Lies by omission: sounds read-only but mutates, safe but discards, whole but filters.
- Means two different things to two different readers.
- Ages badly: relative words like `new`, `old`, `better`, `temp`, `final`.
- Is a junk-drawer word (`stuff`, `misc`, `helper`, `thing`) where a real responsibility exists.
- Invents private shorthand no outsider would recognize.

## Process

1. Pin down the essence:
   - What is it, or what does it do?
   - What distinguishes it from its neighbors?
   - What context surrounds it?
   - What local constraints apply?
2. Explore distinct semantic angles, not spelling tweaks:
   - Domain term: what the problem space calls it
   - Role term: the job it performs in the system
   - Sharper alternative: a stronger word carrying more precision
   - Split: only if the concept is overloaded

## Output Format

- Best fit: `<name>` — one sentence on why it hits the exact meaning.
- Alternatives: 2–3 genuinely different angles with a brief trade-off (e.g., more precise, more domain-grounded, broader).
- Watch out (optional, 1 line): a tempting word that subtly misleads, and why.
- Clarify (optional, 1 line): the missing distinction that would pick a much sharper name.
