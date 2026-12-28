import type { Component } from 'svelte';

import ChangesetIcon from './illustrations/changeset--icon.svelte';
import ChangesetImage from './illustrations/changeset--image.svelte';
import HeroImage from './illustrations/hero-image.svelte';
import ImmutableInfraIcon from './illustrations/immutable-infra--icon.svelte';
import ImmutableInfraImage from './illustrations/immutable-infra--image.svelte';
import MergeQueueIcon from './illustrations/merge-queue--icon.svelte';
import MergeQueueImage from './illustrations/merge-queue--image.svelte';
import ProgressiveRolloutsIcon from './illustrations/progressive-rollouts--icon.svelte';
import ProgressiveRolloutsImage from './illustrations/progressive-rollouts--image.svelte';

export type Illustration = Component<{ width?: string; height?: string }>;

export interface FeatureIllustration {
  icon: Illustration;
  image: Illustration;
}

export interface Illustrations {
  hero: Illustration;
  mergequeue: FeatureIllustration;
  changesets: FeatureIllustration;
  immutableinfra: FeatureIllustration;
  progressiverollouts: FeatureIllustration;
}

export const illustrations: Illustrations = {
  hero: HeroImage,
  mergequeue: {
    icon: MergeQueueIcon,
    image: MergeQueueImage,
  },
  changesets: {
    icon: ChangesetIcon,
    image: ChangesetImage,
  },
  immutableinfra: {
    icon: ImmutableInfraIcon,
    image: ImmutableInfraImage,
  },
  progressiverollouts: {
    icon: ProgressiveRolloutsIcon,
    image: ProgressiveRolloutsImage,
  },
};
