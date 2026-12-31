<script module lang="ts">
  import { onMount } from 'svelte';

  type Phase = 'init' | 'discovered' | 'charter' | 'steps';

  interface Step {
    name: string;
    thinking: string[];
    responses: string[];
    min: number;
    max: number;
  }

  interface Entry {
    name: string;
    thought: string;
    response: string;
    seconds: number;
    done: boolean;
    replied: boolean;
  }

  const STEPS: Step[] = [
    {
      name: 'draft',
      thinking: [
        'reading specs/prd.md, holding output template out of context',
        'gathering problem and appetite in memory before formatting',
      ],
      responses: [
        'Framed problem, 2-week appetite, and 3 non-goals in memory.',
        'Drafted core decisions in memory without schema filler.',
      ],
      min: 3,
      max: 5,
    },
    {
      name: 'lens',
      thinking: [
        'reordering draft around load-bearing boundaries',
        'trimming settled background, isolating open constraints',
      ],
      responses: [
        'Reorganized draft around scope fences and key trade-offs.',
        'Cut settled chatter and centered the load-bearing facts.',
      ],
      min: 5,
      max: 8,
    },
    {
      name: 'presets',
      thinking: [
        'applying fidelity floor and reader expectations',
        'checking handoff invariants without adding new sections',
      ],
      responses: [
        'Locked handoff invariants with zero invented open questions.',
        'Applied fidelity floor across all sections.',
      ],
      min: 4,
      max: 6,
    },
    {
      name: 'references',
      thinking: [
        'grounding claims against live repository paths and symbols',
        'verifying file paths and line anchors in the working tree',
      ],
      responses: [
        'Verified 11 repo paths and symbol anchors against the tree.',
        'Every load-bearing claim linked to its source artifact.',
      ],
      min: 5,
      max: 8,
    },
    {
      name: 'checklist',
      thinking: [
        'disclosing checklist after work, reusing warm context',
        'checking completeness and dependency boundaries inline',
      ],
      responses: [
        '6/6 checks passed; folded 1 boundary gap inline.',
        'All checklist items verified with zero ungrounded claims.',
      ],
      min: 6,
      max: 9,
    },
    {
      name: 'finalize',
      thinking: ['writing sealed document to claimed path, preparing halt', 'flushing final handoff artifact to disk'],
      responses: [
        'Wrote docs/handoff.md and handed control back.',
        'Sealed handoff artifact; returning document path.',
      ],
      min: 2,
      max: 4,
    },
  ];

  const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

  const sample = (step: Step): Entry => ({
    name: step.name,
    thought: step.thinking[rand(0, step.thinking.length - 1)],
    response: step.responses[rand(0, step.responses.length - 1)],
    seconds: rand(step.min, step.max),
    done: false,
    replied: false,
  });
</script>

<script lang="ts">
  let phase = $state<Phase>('init');
  let entries = $state<Entry[]>([]);
  let paused = $state(false);
  let notice = $state('');
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stage: 'idle' | 'working' | 'replying' | 'waiting' = 'idle';
  let cursor = 0;

  const stop = () => {
    if (timer) {
      clearTimeout(timer);
      timer = undefined;
    }
  };

  const schedule = (fn: () => void, ms: number) => {
    stop();
    if (paused) return;
    timer = setTimeout(fn, ms);
  };

  const advance = (idx: number) => {
    if (idx >= STEPS.length) {
      stage = 'idle';
      return;
    }

    cursor = idx;
    stage = 'working';
    entries = [...entries, sample(STEPS[idx])];
    resume();
  };

  const resume = () => {
    if (phase === 'init') {
      schedule(() => {
        phase = 'discovered';
        resume();
      }, 550);
      return;
    }
    if (phase === 'discovered') {
      schedule(
        () => {
          phase = 'charter';
          resume();
        },
        rand(550, 750),
      );
      return;
    }
    if (phase === 'charter') {
      schedule(
        () => {
          phase = 'steps';
          advance(0);
        },
        rand(650, 900),
      );
      return;
    }
    const idx = cursor;
    if (stage === 'working') {
      schedule(
        () => {
          entries = entries.map((entry, i) => (i === idx ? { ...entry, done: true } : entry));
          stage = 'replying';
          resume();
        },
        rand(750, 1150),
      );
      return;
    }
    if (stage === 'replying') {
      schedule(
        () => {
          entries = entries.map((entry, i) => (i === idx ? { ...entry, replied: true } : entry));
          stage = 'waiting';
          resume();
        },
        rand(220, 380),
      );
      return;
    }
    if (stage === 'waiting') {
      schedule(() => advance(idx + 1), rand(650, 950));
    }
  };

  const play = () => {
    stop();
    paused = false;
    phase = 'init';
    entries = [];
    cursor = 0;
    stage = 'idle';

    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      phase = 'steps';
      entries = STEPS.map(item => ({
        name: item.name,
        thought: item.thinking[0],
        response: item.responses[0],
        seconds: item.min,
        done: true,
        replied: true,
      }));
      notice = `Static replay updated (${total}s across 6 steps).`;
      return;
    }

    resume();
  };

  const onpause = () => {
    if (complete) return;
    paused = !paused;
    if (paused) {
      stop();
    } else {
      resume();
    }
  };

  const onreplay = () => {
    play();
  };

  onMount(() => {
    play();
    return stop;
  });

  const complete = $derived(entries.length === STEPS.length && entries.every(entry => entry.replied));
  const total = $derived(entries.reduce((sum, entry) => (entry.done ? sum + entry.seconds : sum), 0));
  const active = $derived(entries.length);
  const discovered = $derived(phase === 'discovered' || phase === 'charter' || phase === 'steps');
  const chartered = $derived(phase === 'charter' || phase === 'steps');
</script>

<section class="visual" data-theme="dark" aria-label="Interactive workflow replay">
  <div class="visual-frame">
    <div class="visual-bar">
      <span class="visual-title q-mono">lean/handoff</span>
      <div class="visual-actions">
        <span class={['visual-badge', { complete }]}>
          {complete ? `DONE ${total}s` : paused ? 'PAUSED' : 'RUNNING'}
        </span>
        {#if !complete}
          <button type="button" class="visual-control" onclick={onpause}>
            {paused ? 'Resume' : 'Pause'}
          </button>
        {/if}
        <button type="button" class="visual-control" onclick={onreplay}>Replay</button>
      </div>
    </div>

    <div class="visual-screen">
      <div class="visual-log">
        <div class="visual-user">
          <span class="visual-who q-mono">you</span>
          <span class="visual-cmd">/qtm handoff the product design requirements</span>
        </div>

        {#if discovered}
          <div class="visual-tool q-mono">
            <span class="visual-tag">MCP</span>
            <span class="visual-call">quantm.loops('handoff')</span>
            <span class="visual-meta">lean/handoff · 30 ms</span>
          </div>
        {/if}

        {#if chartered}
          <div class="visual-turn">
            <div class="visual-tool q-mono">
              <span class="visual-tag">MCP</span>
              <span class="visual-call">quantm.leap('handoff')</span>
              <span class="visual-meta">6 steps</span>
            </div>
            <div class="visual-thought q-mono">steps: draft → lens → presets → references → checklist → finalize</div>
          </div>
        {/if}

        {#each entries as entry (entry.name)}
          <div class="visual-turn">
            <div class={['visual-step', 'q-mono', entry.done ? 'done' : 'running']}>
              <span class="visual-glyph" aria-hidden="true">
                {entry.done ? '✓' : '▸'}
              </span>
              <span class="visual-leap">quantm.leap('{entry.name}')</span>
              <span class="visual-duration">
                {entry.done ? `done ${entry.seconds}s` : 'running…'}
              </span>
            </div>
            {#if !entry.replied}
              <div class="visual-thought q-mono">
                {entry.thought}
              </div>
            {:else}
              <div class="visual-response">
                <span class="visual-dot" aria-hidden="true">●</span>
                <span>{entry.response}</span>
              </div>
            {/if}
          </div>
        {/each}

        <div class="visual-cursor q-mono" aria-hidden="true">
          <span class="visual-prompt">&gt;</span>
          <span class="q-cursor"></span>
        </div>
      </div>
    </div>

    <div class="visual-foot q-mono">
      <span>
        {#if complete}
          6/6 steps disclosed, 0 lookahead leaked
        {:else if active > 0}
          step {active} in focus, future steps hidden
        {:else}
          calling quantm mcp…
        {/if}
      </span>
      <span>lean/handoff</span>
    </div>
  </div>
  <span class="sr-only" aria-live="polite">{notice}</span>
</section>
