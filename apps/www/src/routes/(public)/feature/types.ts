import type { Illustration } from '@quantm.io/ui';

export interface FeatureHighlightData {
  title: string;
  description: string;
}

export interface FeatureData {
  name: string;
  description: string;
  highlights: FeatureHighlightData[];
  icon: Illustration;
  image: Illustration;
}
