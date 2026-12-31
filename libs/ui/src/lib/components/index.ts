import Root from './field.svelte';
import Input from './input.svelte';

export { default as Button, type Props as ButtonProps } from './button.svelte';
export { default as Icon, type Props as IconProps } from '../icon/icon.svelte';
export type { Props as FieldProps } from './field.svelte';
export type { Props as FieldInputProps } from './input.svelte';

export const Field = Object.assign(Root, { Input });
