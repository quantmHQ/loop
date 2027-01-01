import type { Component } from 'svelte';

import AlignmentIcon from './alignment-icon.svelte';
import AlignmentImage from './alignment-image.svelte';
import BatteriesIcon from './batteries-icon.svelte';
import BatteriesImage from './batteries-image.svelte';
import DisclosureIcon from './disclosure-icon.svelte';
import DisclosureImage from './disclosure-image.svelte';
import EnrichmentIcon from './enrichment-icon.svelte';
import EnrichmentImage from './enrichment-image.svelte';
import FirstPrinciplesIcon from './first-principles-icon.svelte';
import FirstPrinciplesImage from './first-principles-image.svelte';
import HarnessesIcon from './harnesses-icon.svelte';
import HarnessesImage from './harnesses-image.svelte';
import PolicyIcon from './policy-icon.svelte';
import PolicyImage from './policy-image.svelte';

export interface Dimensions {
  width?: string;
  height?: string;
}

export type Illustration = Component<Dimensions>;
export type Visual = Component<Record<string, never>>;

export interface FeatureIllustration {
  icon: Illustration;
  image: Visual;
}

export interface Illustrations {
  disclosure: FeatureIllustration;
  firstprinciples: FeatureIllustration;
  alignment: FeatureIllustration;
  enrichment: FeatureIllustration;
  policy: FeatureIllustration;
  batteries: FeatureIllustration;
  harnesses: FeatureIllustration;
}

export const illustrations: Illustrations = {
  disclosure: {
    icon: DisclosureIcon,
    image: DisclosureImage,
  },
  firstprinciples: {
    icon: FirstPrinciplesIcon,
    image: FirstPrinciplesImage,
  },
  alignment: {
    icon: AlignmentIcon,
    image: AlignmentImage,
  },
  enrichment: {
    icon: EnrichmentIcon,
    image: EnrichmentImage,
  },
  policy: {
    icon: PolicyIcon,
    image: PolicyImage,
  },
  batteries: {
    icon: BatteriesIcon,
    image: BatteriesImage,
  },
  harnesses: {
    icon: HarnessesIcon,
    image: HarnessesImage,
  },
};
