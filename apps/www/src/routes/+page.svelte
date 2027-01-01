<script module lang="ts">
  import ContextLoop from '#lib/components/context-loop.svelte';
  import HarnessBand from '#lib/components/harness-band.svelte';
  import Hero from '#lib/components/hero.svelte';
  import KnowledgePolicy from '#lib/components/knowledge-policy.svelte';
  import Stats from '#lib/components/stats.svelte';
  import WorkflowsTable from '#lib/components/workflows-table.svelte';

  import type { PageProps } from './$types';
</script>

<script lang="ts">
  let { data }: PageProps = $props();
</script>

<Hero {...data.hero} />

<Stats items={data.stats} />

<ContextLoop stages={data.stages} />

<KnowledgePolicy items={data.capabilities} />

<WorkflowsTable items={data.workflows} />

<HarnessBand cmd={data.hero.cmd} harnesses={data.harnesses} />
