import type { Component } from 'svelte';

import ChangesetIcon from './changeset--icon.svelte';
import ChangesetImage from './changeset--image.svelte';
import HeroImage from './hero-image.svelte';
import ImmutableInfraIcon from './immutable-infra--icon.svelte';
import ImmutableInfraImage from './immutable-infra--image.svelte';
import MergeQueueIcon from './merge-queue--icon.svelte';
import MergeQueueImage from './merge-queue--image.svelte';
import ProgressiveRolloutsIcon from './progressive-rollouts--icon.svelte';
import ProgressiveRolloutsImage from './progressive-rollouts--image.svelte';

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
