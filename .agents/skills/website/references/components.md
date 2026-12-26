# Components Reference

Svelte 5 component authoring conventions for `@quantm.io/ui/components`. Adapted from rexun's components skill. Use when creating, modifying, or evolving the shared component library in `libs/ui/src/lib/components/`.

## Two Tiers

Every component is either **Simple** or **Complex**. All components live under `src/lib/components/` in `libs/ui`.

| Tier        | Files                              | When                                                                                                                                     |
| ----------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **Simple**  | `name.svelte`, barrel entry        | Default. Props-driven, single responsibility.                                                                                            |
| **Complex** | Multi-file, a folder per component | Either: (1) orchestrates complex business logic that drives UI, or (2) a contextual family where components work together via namespace. |

## File Naming

- **kebab-case** for all files and folders (`badge.svelte`, `drop-zone.svelte`).
- **Prefer one-word filenames** when possible.
- **Never** `PascalCase` or `camelCase` for filenames.
- **Component names** in imports: `PascalCase` (`import { Hello } from '@quantm.io/ui/components'`).

## The Two-Script Pattern

`<script module lang="ts">` for imports and the `Props` interface. `<script lang="ts">` for business logic and `$props()` destructuring. Imports never go in the instance script.

```svelte
<script module lang="ts">
  export interface Props {
    state?: 'primary' | 'positive' | 'negative' | 'warn' | 'muted';
    size?: 'sm' | 'md' | 'lg';
  }
</script>

<script lang="ts">
  let { state = 'primary', size = 'md' }: Props = $props();
</script>

<!-- markup -->

<style lang="postcss">
</style>
```

## Three-Axis Composition

Color-aware components compose from three independent axes applied as CSS classes:

- **state** — color palette: `primary`, `positive`, `negative`, `warn`, `muted`
- **size** — scale: `sm`, `md`, `lg`
- **kind** — visual fill treatment, varies per component (`ghost`, `vibrant`, `pill`, `solid`, …)

No named variants. No `btn-primary-danger-sm`. Just compose: `class={[state, size, kind]}`.

The absence of a prop is the default style. When no axis class is applied, the base CSS rule already produces the default appearance. Each axis should enumerate only the alternatives to that default.

Five canonical states only. Never introduce synonyms. "Danger" is `negative`. "Success" is `positive`. "Info" is `primary`. "Secondary" is `muted`.

## Barrel Exports

One-line re-export per component in `src/lib/components/index.ts`; the library root (`src/lib/index.ts`) star-exports the components barrel. Prefix exported types with the component name (`HelloProps`) to prevent naming collisions when the barrel re-exports from multiple modules.

## Props and Events

- **Shorthand assignment:** Name local variables to match the target prop (`<DropList {payloads} />`).
- **Lowercase events:** All custom event callbacks are lowercase (`ondrop`, `onremove`). Never camelCase.
- **One-word props.** Prop names must be one word, entirely lowercase. If multi-word becomes unavoidable, combine into one word in all lowercase — no snake_case, no camelCase.
- **Typed props over children.** Use a typed prop when the content is always the same shape (text, a number, a label). Accept `children: Snippet` only when the content varies in structure.
- **Props as classes.** State/size/kind applied as CSS class names, not conditional styles.

## CSS

- All values via design tokens — see [styling.md](styling.md). No hardcoded dimensions, colors, or font sizes.
- Styles in the `.svelte` file's `<style lang="postcss">` block. Never separate CSS files. Never inline styles.

## Imports

- **Within the library:** direct relative imports within a component's folder; the barrel between components.
- **From the app:** always import via the package — `@quantm.io/ui/components` (the barrel) or `@quantm.io/ui` (the root re-export). Never deep file imports.

## Stories

Rexun's convention: every component carries `<name>.stories.ts` beside it — CSF via `@storybook/sveltekit`, one showcase view per component, controls for visible props only. The full convention lives in rexun's components skill. Storybook is not yet installed in this workspace; the convention applies when it lands.
