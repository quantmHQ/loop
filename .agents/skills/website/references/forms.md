# Forms

## SPA-Mode superForm

Use `sveltekit-superforms` in SPA mode with Zod validation.

## The Pattern

### Setup

```svelte
<script lang="ts">
  import { superForm as superform } from 'sveltekit-superforms';
  import { zod4 } from 'sveltekit-superforms/adapters';

  import type { SuperFormsOnUpdate } from '$lib/types';

  const init: FormData = {
    name: '',
    description: '',
  };

  const validators = zod4(ZFormData);

  const onUpdate: SuperFormsOnUpdate<FormData, null> = async ({ form: f }) => {
    if (!f.valid) return;

    // handle validated submission
  };

  const { form, enhance, submitting } = superform(init, {
    SPA: true,
    resetForm: false,
    validators,
    onUpdate,
  });
</script>
```

### Template

```svelte
<form method="POST" use:enhance>
  <label for="name">Name</label>
  <input id="name" name="name" type="text" bind:value={$form.name} />

  <label for="description">Description</label>
  <input id="description" name="description" type="text" bind:value={$form.description} />

  <button type="submit" disabled={$submitting}>
    {$submitting ? 'Submitting...' : 'Submit'}
  </button>
</form>
```

## Required Pieces

| Piece               | Source                          | Purpose                                                |
| ------------------- | ------------------------------- | ------------------------------------------------------ |
| Schema & type       | Shared / generated schemas      | Runtime validation and TypeScript form payload type    |
| `zod4()` adapter    | `sveltekit-superforms/adapters` | Bridges Zod schema into `superForm`                    |
| `superForm()`       | `sveltekit-superforms`          | Initializes reactive form state                        |
| `SPA: true`         | `superForm` option              | Skips server round-trip — all logic runs in `onUpdate` |
| `use:enhance`       | `superForm` action              | Progressive enhancement for the `<form>` element       |
| `onUpdate` callback | Typed via `$lib/types`          | Handles validated submission                           |

## Key Rules

1. **Always `SPA: true`** — server form actions are incompatible with static/client-only builds.
2. **Always `use:enhance`** — without it, submitting triggers a full page reload.
3. **Reuse shared Zod schemas and types** — avoid duplicating validation schemas or form interfaces locally when a shared schema exists.
4. **`resetForm: false`** when the form should retain input on submit; keep default (`true`) for forms that should clear.
5. **`$form` and `$submitting` are stores** — bind inputs with `bind:value={$form.field}` and disable submit buttons with `disabled={$submitting}`.

## Type Helpers

Place shared superForm callback types in `$lib/types/superforms.ts` (e.g., `SuperFormsOnError`, `SuperFormsOnResult`, `SuperFormsOnSubmit`, `SuperFormsOnUpdate`, `SuperFormsOnUpdated`):

```ts
import type { SuperFormsOnUpdate } from '$lib/types';

const onUpdate: SuperFormsOnUpdate<FormData, null> = async ({ form: f }) => {
  // ...
};
```

## Dos and Don'ts

❌ BAD: Manual form state with `onsubmit`

```svelte
<script lang="ts">
  let name = $state('');
  const onsubmit = async () => {
    // manual submit
  };
</script>
```

✅ GOOD: `superForm` with `zod4()` validation and `onUpdate`.

❌ BAD: `superForm` without `SPA: true`

```ts
const { form } = superform(init, { validators });
```

✅ GOOD: `SPA: true` with `onUpdate`

```ts
const { form, enhance } = superform(init, {
  SPA: true,
  validators,
  onUpdate,
});
```

❌ BAD: `<form>` without `use:enhance`

```svelte
<form method="POST">
```

✅ GOOD: `<form>` with `use:enhance`

```svelte
<form method="POST" use:enhance>
```
