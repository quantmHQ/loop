import type { Illustration, Visual } from '#lib/illustrations';

export interface FeatureLink {
  label: string;
  href: string;
}

export interface FeatureHighlightData {
  title: string;
  description: string;
  link?: FeatureLink;
}

export interface FeatureData {
  id?: string;
  name: string;
  description: string;
  highlights: FeatureHighlightData[];
  icon: Illustration;
  image: Visual;
}
