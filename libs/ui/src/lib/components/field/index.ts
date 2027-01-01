import { Input } from '../input';
import Root from './field.svelte';

export type { Props as FieldProps } from './field.svelte';

export const Field = Object.assign(Root, { Input });
