import type { Illustration } from '#lib/illustrations';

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
