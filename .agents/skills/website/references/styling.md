# Styling Reference

CSS authoring conventions for the workspace's Svelte components. Adapted from rexun's styles skill. Every agent that writes a `<style>` block must follow these.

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
| Unique element in scope (`<nav>`, `<aside>`, `<ul>`, `<h1>`) | Element selector: `nav {}`, `h1 {}`                    |
| Multiple siblings of same tag with different styles           | Modifier classes: `button { &.primary {} &.ghost {} }` |
| Generic container (`div`, `span`)                             | Block class: `.card {}`, `.uploadzone {}`              |

## CSS Custom Properties (Tokens)

The token vocabulary lives in `@quantm.io/ui`'s base stylesheet (`src/lib/theme.css`), loaded by the app's root layout via `import '@quantm.io/ui/styles'`. The stylesheet is plain CSS with `postcss-nested` — never SCSS.

### Semantic Tokens Only in Components

Theme-suffixed variables (`--text-1-dark`, `--surface-2-light`) are **forbidden** in components. They exist only in the library's theme mapping layer. Components always use semantic tokens:

```css
color: var(--text-1);
background: var(--surface-1);
border: 1px solid var(--border);
```

```css
/* FORBIDDEN in components */
color: var(--text-1-dark);
background: var(--surface-2-light);
```

The semantic set: `--text-1` and `--text-2`, `--surface-1` through `--surface-4`, `--background`, `--border` and `--border-hover`, `--brand`, `--link`, `--link-visited`, `--highlight`, `--focus`, `--error`, the typography scale (`--font-*`, `--size-header-*`), the shadows (`--shadow-*`), and the z-index scale (`--z-*`).

### Translucent Colors

`rgba()` cannot accept `var()` as the color argument. Use `color-mix()`:

```css
/* BAD — does not work */
background: rgba(var(--brand), 0.3);

/* GOOD */
background: color-mix(in srgb, var(--brand) 30%, transparent);
```

### Theme Switching

Components never contain `@media (prefers-color-scheme: dark)` blocks or `:global()` theme overrides. Rely on semantic tokens and the library's mapping layer: dark is the default, `prefers-color-scheme: light` and the `[color-scheme]` attribute selectors switch the mapping — all inside `theme.css`, never inside components.

## Dos and Don'ts

- Element selectors over classes when the tag is unambiguous in scope
- Flat markup over unnecessary nesting
- `/* comment */` in `<style>`, never `// comment`
- Styles in the `.svelte` file's `<style lang="postcss">` block, never separate CSS files
- `color-mix()` for derived transparency, never `rgba()` with token arguments
- No unnecessary wrapper elements — apply styles directly to the element that needs them
