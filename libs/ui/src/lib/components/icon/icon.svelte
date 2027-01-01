<script module lang="ts">
  import Icon, { type IconProps } from '@iconify/svelte';
  import type { SVGAttributes } from 'svelte/elements';

  import data from './icons.json';
  /**
   * Properties for the Icon component.
   */
  export interface Props extends SVGAttributes<SVGSVGElement> {
    /** The lookup name of the icon. */
    name: string;
    /** The width and height of the icon. */
    size?: number;
  }
</script>

<script lang="ts">
  let { name, size = 24, class: className, ...rest }: Props = $props();

  const icon = $derived((data.icons as Record<string, { body: string }>)[name]);

  // @ts-expect-error -- @iconify/svelte types its props more narrowly than Svelte 5's null-allowing DOM attributes; forwarded attributes are runtime-valid.
  const forwarded: IconProps = $derived({ ...rest });
</script>

{#if icon}
  <Icon {...forwarded} {icon} width={size} height={size} class={className} />
{/if}
