---
name: typescript
description: >
  TypeScript coding conventions for the Rexun monorepo. Load whenever writing,
  editing, or auditing any .ts, .svelte, or .svelte.ts file. Covers naming
  rules, brevity mandate, type conventions, and declaration patterns. These
  rules are non-negotiable.
---

# TypeScript Coding Conventions

**CRITICAL AI DIRECTIVE:** You are operating in a codebase that strictly rejects enterprise-style JavaScript/TypeScript verbosity. You must adopt a Go-idiomatic mindset: extreme brevity is mandatory. Rely entirely on context. If you can express an intent in one word or a standard abbreviation, you must do so. You are forbidden from using `camelCase` for internal variables, methods, or functions.

## The Exemption Disclaimer (Third-Party & Generated Code)

Our codebase relies heavily on auto-generated code (e.g., Prisma schemas) and third-party libraries.

- **The Override:** The strict naming rules below **DO NOT APPLY** to imported third-party code, external APIs, or auto-generated interfaces.
- **The Action:** If an external library requires `camelCase` payloads, configuration objects, or method calls, use them exactly as required. Do not attempt to map, wrap, or force external code into our minimalist conventions. Do not fight the generator or the external library.

## Rules

### The "Go-Idiomatic" Brevity Mandate

Your default behavior must be minimal. When choosing a name, work through this list **in order** — stop at the first option that fits:

1. **Standard abbreviation** — Use only abbreviations that are established conventions in programming or adjacent fields (`req`, `ctx`, `err`, `db`, `rx`, `tx`, `config`, `raw`) and the counter/accumulator idiom (`i`, `n`, `idx`). **Never invent new abbreviations.** If it isn't already a recognized convention in programming or a directly adjacent field, it does not qualify — reach for a real word instead.
2. **One precise word** — The default. A single strong word is the baseline expectation for every identifier.
3. **A better single word** — If the obvious word doesn't quite fit, prefer finding a more precise single word over falling back to multi-word names. Renaming to a better word always beats stretching into two.
4. **Multi-word, last resort** — Only when one word genuinely cannot carry the meaning. For fields, use `snake_case` (e.g., `api_key`); see Fields below.

If a name reads like a sentence or contains redundant nouns, it is a violation. Let the surrounding context (the class name, the module name, or the namespace) do the talking.

### Variables, Functions, and Methods (The One-Word Rule)

- **Absolute Rule:** Variables, standalone functions, and class methods MUST be **exactly one word**, entirely lowercase. This is non-negotiable.
- **Purposeful Verbs:** Functions and methods are actions. Use a single, strong verb (e.g., `extract`, `run`, `build`, `parse`, `rx`, `tx`).
- **Zero `camelCase`:** You will never use `camelCase`.
- **Constants:** Immutable, module-level constants are the one exception — use `UPPER_SNAKE_CASE` (e.g., `MAX_RETRIES`, `DEFAULT_TIMEOUT`).

```typescript
// ❌ BAD: Verbose, camelCase, enterprise-style
const userData = { ... };
const fetchUserProfile = () => { ... };
class Parser { public executeParsing() { ... } }

// ✅ GOOD: Brutal brevity, single words, verbs for actions
const user = { ... };
const extract = () => { ... };
class Parser { public run() { ... } }
```

### Namespaces (The "Honking Great Idea" Rule)

To quote the Zen of Python: _"Namespaces are one honking great idea -- let's do more of those!"_

This is exactly **how** we enforce the one-word rule without losing clarity. Instead of mashing nouns and verbs together into `camelCase` monstrosities, we group pure, single-word functions inside a namespace (an object or module). The namespace provides the noun; the function provides the verb.

```typescript
// ❌ BAD: camelCase, verb+noun combinations
const parsePdf = () => {};
const analyzePdf = () => {};
const tagPdf = () => {};

// ✅ GOOD: Namespace provides the noun, functions are pure one-word verbs
const parse = () => {};
const analyze = () => {};
const tag = () => {};
const chunk = () => {};

export const pdf = { parse, analyze, tag, chunk };

// Usage relies perfectly on context: pdf.parse()
```

### Class Structure: PascalCase, Modifiers, and Fields

- **Classes/Types:** `class`, `type`, and `interface` definitions are the ONLY structures allowed to use `PascalCase`.
- **Explicit Modifiers:** You MUST explicitly declare `public`, `private`, or `protected` on all class fields and methods. Never rely on TypeScript's default `public` assumption.
- **Fields (Properties):** Use `snake_case` for class fields _only if multiple words are absolutely unavoidable_ (e.g., `api_key`). However, **one word is always preferred**, and the surrounding type already supplies context, so gratuitous qualifiers and suffixes must be dropped.

```typescript
// ❌ BAD: the suffix restates what the enclosing type already implies
interface Article {
  body_text: string;
  created_at: Date;
}

// ✅ GOOD: one word where context suffices; snake_case only when unavoidable
interface Article {
  body: string;
  created_at: Date;
}
```

```typescript
// ❌ BAD: Redundant nouns, camelCase, missing modifiers
class DataParser {
  dbConnection: string;
  rawData: any;
  parseData() { ... }
}

// ✅ GOOD: PascalCase class, explicit modifiers, extreme brevity.
// Context makes "data" and "db" obvious.
class DataParser {
  private connection: string;
  private raw: any;           // "raw" implies raw data
  private api_key: string;    // snake_case used ONLY because it's a rigid two-word concept

  public run() { ... }        // ONE WORD method
  public rx() { ... }         // ONE WORD method
}
```

### No Double Jeopardy (Contextual Naming)

Never repeat the context. If the class, namespace, object, or module provides the context, dropping the context from the property or method name is mandatory.

```typescript
// ❌ BAD: Oxymoronic / Redundant
const config = { configTheme: 'dark' };
class UserService {
  public auth_user() {} // "user" is already in the class name
}

// ✅ GOOD: Context is implied
const config = { theme: 'dark' };
class UserService {
  public auth() {}
}
```

### Event Handlers

Functions or methods triggered by events must use the `on` prefix. Because `camelCase` is banned and methods/functions must be one word, simply combine them into a single lowercase word.

```typescript
// ❌ BAD: onClick, on_submit, handleReceive
// ✅ GOOD: onclick, onsubmit, onreceive
```

### Declarations & Types

- **Prefer Fat Arrows:** Use arrow functions (`const run = () => {}`) for standalone functions instead of the `function` keyword. **The ONLY exceptions** are when dynamic `this` binding is explicitly required or for top-level exported functions where hoisting is absolutely necessary.
- **No Inline Types:** Do NOT define complex types or interfaces inline within function signatures. Extract them to a `PascalCase` definition above the function.
- **`interface` for shapes, `type` for unions and signatures:** Use `interface` to define object shape and data contracts. Use `type` ONLY for union types, mapped types, or function signatures. Never use `type` where an `interface` would suffice.

```typescript
// ❌ BAD: Using `type` for object shapes
type Payload = { id: string; token: string };
type Status = 'active' | 'inactive';
type Handler = (event: Event) => void;

// ✅ GOOD: `interface` for shapes, `type` only for unions/signatures
interface Payload {
  id: string;
  token: string;
}
type Status = 'active' | 'inactive';
type Handler = (event: Event) => void;
```

```typescript
// ❌ BAD: Inline typing
const parse = (data: { id: string; token: string }) => { ... }

// ✅ GOOD: Extracted interface
interface Payload {
  id: string;
  token: string;
}
const parse = (data: Payload) => { ... }
```

### Nullability: `undefined` Over `null`

- **Prefer optional fields:** Use `field?: T` instead of `field: T | null`. `undefined` is the language-native absence value — one "empty" state to check, no `??` / `== null` machinery to reconcile two of them.
- **`null` is the exception:** Use it only where it carries explicit meaning — mirroring an external API or JSON contract that uses `null`, or state that must distinguish "cleared" from "never set".

```typescript
// ❌ BAD: nullable field — two absence values to juggle
interface Article {
  summary: string | null;
}

// ✅ GOOD: optional field — one absence value
interface Article {
  summary?: string;
}
```

### Single Responsibility Principle (SRP)

Every function, class, and module must have one, and only one, reason to change. If a function requires the word "and" to describe what it does, it violates SRP and must be split into smaller, composable units.
