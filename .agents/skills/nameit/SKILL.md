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

**Local conventions always win.** If a project, repo, or user defines rules for word count, brevity, abbreviations, casing, prefixes, allowed verbs, or namespaces, follow those strictly. This skill governs _meaning and word choice_, never overrides local constraints.

## Core Principles

1. **Name what, not how.** Capture the concept or outcome, not the temporary mechanism behind it.
2. **Tell the truth.** A name must match reality—don't pick a word that hides side effects, mutations, lossy behavior, or narrowed scope.
3. **Use the sharpest word available.** Before settling for a vague term or piling on qualifiers, search for a more exact single word:
   - Weak: _get_ → sharper: _read_, _fetch_, _load_, _find_, _derive_, _pop_, _peek_
   - Weak: _change_ → sharper: _rename_, _shift_, _replace_, _patch_, _convert_, _normalize_
   - Weak: _remove_ → sharper: _delete_, _drop_, _evict_, _purge_, _unlink_, _strip_, _clear_
   - Weak: _check_ → sharper: _verify_, _validate_, _probe_, _match_, _audit_
   - Weak: _info / data_ → sharper: _payload_, _record_, _summary_, _snapshot_, _meta_, _raw_
4. **Stay consistent with vocabulary.** One concept gets one term across the whole domain. Don't drift between near-synonyms (_client_ / _customer_ / _user_) unless they represent genuinely different things.
5. **Respect context.** Never repeat meaning already supplied by the enclosing scope, owner, or namespace. Let the container carry the noun so members can stay crisp.
6. **Keep boundaries clean.** If you can't find a clean name, check whether the thing is doing two unrelated jobs. Splitting it usually makes both names obvious.

## Warning Signs

Question a candidate name if it:

- **Lies by omission** (sounds read-only but mutates, sounds safe but discards, sounds whole but filters)
- **Could mean two different things** to two different readers
- **Ages badly** (relative words like _new_, _old_, _better_, _temp_, _final_)
- **Is a junk-drawer word** (_stuff_, _misc_, _helper_, _thing_) when a real responsibility exists
- **Invents private shorthand** no outsider would recognize (follow local rules for which established abbreviations are allowed)

## Process

1. **Pin down the essence:**
   - What _is_ it or what _does_ it do?
   - What exact distinction separates it from its neighbors?
   - What context already surrounds it (so we don't repeat it)?
   - What local naming constraints apply?
2. **Explore distinct semantic angles** (not minor spelling tweaks):
   - Domain term (what people in the problem space call it)
   - Role term (what job it performs in the system)
   - Tighter/sharper alternative (a stronger word that carries more precision)
   - Split suggestion (only if the concept is overloaded)
3. **Filter every candidate** through the local conventions _before_ presenting it. Never suggest a name that breaks an active rule.

## Output Format

- **Best fit:** `<name>` — one sentence on why it hits the exact meaning.
- **Alternatives:** 2–3 genuinely different angles with a brief trade-off (e.g., _more precise_, _more domain-grounded_, _broader_).
- **Watch out:** _(optional, 1 line)_ a tempting word that subtly misleads and why.
- **Clarify:** _(optional, 1 line)_ if one missing distinction would pick a much sharper name.

```

```
