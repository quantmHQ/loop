# Phase .02: the kit ships Button, Input, and Field; the demo route galleries them

## What changed

- `libs/ui/src/lib/components/button.svelte` — new. One shape (`--q-r-md`), kinds `primary`/`secondary`/`ghost`, sizes `sm`/`md`/`lg` on the shared control-height ladder; `href` renders an anchor. `class` and rest forward.
- `libs/ui/src/lib/components/input.svelte` — new. Text input on the md rung (40px); `invalid` paints the dashed `--q-error` border and sets `aria-invalid`; it validates nothing.
- `libs/ui/src/lib/components/field.svelte` — new. The label wraps the control, so association is implicit. Helper or error renders under the control. The consuming form owns `aria-describedby`.
- `libs/ui/src/lib/components/index.ts` — exports `Button` and the `Field` namespace; `Field.Input` carries the input through rexun's `Object.assign` pattern. Prefixed types: `ButtonProps`, `FieldProps`, `FieldInputProps`. The `Hello` export went.
- `libs/ui/src/lib/components/hello.svelte` — deleted. It was the only reader of tokens the sheet does not define.
- `libs/ui/src/routes/+page.svelte` — the scaffold route is now a gallery: all kinds, all sizes, the anchor form, and both `Field` wirings. It consumes the public barrel; the input renders as `Field.Input`.
- `libs/ui/src/routes/+layout.svelte` — imports the token sheet. The kit preview painted no tokens before this import.

## Decisions

- The input family uses rexun's namespacing: `Field` is the root, and `Object.assign(Field, { Input })` attaches `Field.Input`. No standalone `Input` export exists. The human ruled this shape over the brief's table, which listed `Input` as a standalone row.
- No `:global` selector in any Svelte style block. Each component owns its class names; cross-component selectors never appear.
- Flat component files, not rexun's directory-per-component. The repo's components convention (`components.md`, Simple tier) governs file layout; the consumed surface is rexun's.
- Button default kind is `primary`. The sheet's grammar carries ghost paint in the base rule; every render still emits its kind class.
- `Input` has no `size` prop. The brief's table lists sizes for Button only; the input holds the md rung. The native `size` attribute is omitted from Props because CSS owns the dimensions.
- `Field` derives message ids from the label: `"Email"` gives `email-error` and `email-helper`. The form wires `aria-describedby` with the same slug. Duplicate labels in one form collide; the site runs one form.
- Focus paint lives in the sheet's base `:focus-visible` rule. Components add no focus rule, so the kit strips no outline.
- Reduced motion rides the sheet's global collapse rule.
- Paint carries two literals by contract: the 1px hairline border and the primary hover lift `translateY(-1px)`. `DESIGN.md` fixes both; the sheet defines no token for either. Every other color, size, radius, duration, shadow, and spacing read is a sheet name.
- `disabled` paints nothing. The sheet defines no disabled tokens; the rule sets the cursor only.

## Out-of-set ledger

No improvised deviation changed product. The diff stayed inside the ordered edit set.

Two edge paths are known and unruled; both sit outside this phase's done-when:

- A label-less `Field` derives no message id, so `aria-describedby` has nothing to aim at.
- `disabled` with `href` does nothing: anchors have no disabled mechanism, and no `aria-disabled` is emitted.

The `disabled` prop keeps the rexun reference's narrowed type. Its lifted comment was deleted under repo comment rules; restore-or-keep is a human call.
