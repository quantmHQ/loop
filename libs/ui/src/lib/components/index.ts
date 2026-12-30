import Input from './input.svelte';
import Root from './field.svelte';

export { default as Button, type Props as ButtonProps } from './button.svelte';
export type { Props as FieldProps } from './field.svelte';
export type { Props as FieldInputProps } from './input.svelte';

export const Field = Object.assign(Root, { Input });
