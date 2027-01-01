import type { FeatureData } from '#lib/components/feature';
import type { Stat } from '#lib/components/stats.svelte';
import { type Illustrations, illustrations } from '#lib/illustrations';

import type { PageLoad } from './$types';
import data from './data.json';

type FeatureKey = keyof Illustrations;

interface Copy {
  hero: { title: string; content: string; cmd: string; caption: string };
  stats: Stat[];
  features: (Omit<FeatureData, 'icon' | 'image'> & { key: FeatureKey })[];
}

export const load: PageLoad = () => {
  const copy = data as Copy;

  const features = copy.features.map(feature => ({
    ...feature,
    icon: illustrations[feature.key].icon,
    image: illustrations[feature.key].image,
  }));

  return {
    hero: copy.hero,
    stats: copy.stats,
    features,
    title: 'Context Engineering for long running agents | Quantm',
    description: copy.hero.content.replace(/<[^>]*>/g, ''),
  };
};
