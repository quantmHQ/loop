import { illustrations } from '@quantm.io/ui';
import type { Illustrations } from '@quantm.io/ui';

import type { PageLoad } from './$types';
import data from './data.json';
import type { FeatureData } from './feature';

type FeatureKey = Exclude<keyof Illustrations, 'hero'>;

interface Copy {
  hero: { title: string; content: string };
  features: (Omit<FeatureData, 'icon' | 'image'> & { key: FeatureKey })[];
}

export const load: PageLoad = () => {
  const copy = data as Copy;

  const hero = { ...copy.hero, image: illustrations.hero };
  const features = copy.features.map(feature => ({
    ...feature,
    icon: illustrations[feature.key].icon,
    image: illustrations[feature.key].image,
  }));

  return {
    hero,
    features,
    title: 'Release 15x faster. Rollback in Minutes! | Quantm',
    description: copy.hero.content.replace(/<[^>]*>/g, ''),
  };
};
