---
name: stylesheets
description: >
  CSS authoring conventions for @rexun/website. Covers scoped styles,
  PostCSS nesting, class naming, token usage, theme handling, and
  element-vs-class selector rules. Must be loaded by any agent writing
  component or page CSS.
---

# Styles Skill (@rexun/website CSS)

Rules for writing CSS in Svelte components. Every agent that writes `<style>` blocks must follow these.

## Scoped Styles

Svelte styles are scoped by default. Each component's `<style>` block is isolated. Write clean, simple selectors without worrying about global conflicts.

## BEM Naming with PostCSS `&-`

Use BEM (Block-Element-Modifier) enforced by `postcss-nested`. Every CSS structure follows this pattern:

```css
.card {
  /* Block */

  &-header {
    /* Element */
  }

  &.positive {
    /* Modifier */
  }
}
```

### Rules

- **Block**: one word, no separators. When the concept is two words, combine them: `waitlist`, `dropzone`, `uploadzone`. Never hyphenate: not `wait-list`, `drop-zone`.
- **Element**: `&-word` only. Produces `.block-word`. Never hand-write `.card-header` in CSS or HTML — let `&-` generate it.
- **Modifier**: single-word subclass. `&.positive`, `&.loading`, `&.selected`. Never `&-is-positive` or `&.card-positive`.
- **One level deep.** `&-header` is fine. `&-header-title` is not. Flatten the markup instead.
- **Short and direct.** No `&-userAuthenticationContainerWrapper`.

### Why no hand-written compound names?

Manually written `.card-header` blurs whether it's a block called `card-header` or an element of `card`. The `&-` pattern makes the parent-child relationship visually explicit in the CSS source.

### Selector Choice

Svelte scopes all styles to the component. The only reason to add a class is disambiguation between sibling elements of the same tag.

| Scenario                                                      | Approach                                               |
| ------------------------------------------------------------- | ------------------------------------------------------ |
| Unique element in scope (`<nav>`, `<aside>`, `<ul>`, `<img>`) | Element selector: `nav {}`, `aside {}`                 |
| Multiple siblings of same tag with different styles           | Modifier classes: `button { &.primary {} &.ghost {} }` |
| Generic container (`div`, `span`)                             | Block class: `.card {}`, `.uploadzone {}`              |

## CSS Custom Properties (Tokens)

### Semantic Tokens Only in Components

Theme-specific variables (`--text-dark`, `--surface-light`) are **forbidden** in components. They exist only in `app.css` for the mapping layer. Components always use semantic tokens:

```css
color: var(--text);
background: var(--surface);
border: 1px solid var(--stroke);
```

```css
/* FORBIDDEN in components */
color: var(--text-dark);
background: var(--surface-light);
```

### Translucent Colors

`rgba()` cannot accept `var()` as the color argument. Use `color-mix()`:

```css
/* BAD — does not work */
background: rgba(var(--primary), 0.3);

/* GOOD */
background: color-mix(in srgb, var(--primary) 30%, transparent);
```

### Theme Switching

Components never contain `@media (prefers-color-scheme: dark)` blocks or `:global()` theme overrides. Rely on semantic tokens and the global mapping layer in `app.css`.

## Dos and Don'ts

- Element selectors over classes when the tag is unambiguous in scope
- Flat markup over unnecessary nesting (`<div class="card">...</div>`, not `<div class="card"><div class="card-body">...</div></div>`)
- `/* comment */` in `<style>`, never `// comment`
- Styles in `.svelte` file's `<style>` block, never separate CSS files
- `color-mix()` for derived transparency, never `rgba()` with token arguments
- No unnecessary wrapper elements — apply styles directly to the element that needs them
