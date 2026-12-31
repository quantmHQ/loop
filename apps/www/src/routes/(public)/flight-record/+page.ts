import type { PageLoad } from './$types';

export const load: PageLoad = () => ({
  title: 'From PRD to Pull Request: the flight record | Quantm',
  description:
    'The requirements document committed at 07:10. The pull request landed at 10:12. Between those commits: two phases, seven commits, six review rounds, two live planning inputs, three automated OKF-grounded planner rulings, and twenty-four agents.',
});
