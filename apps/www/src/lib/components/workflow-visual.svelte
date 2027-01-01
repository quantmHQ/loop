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

  const seed = (): Entry[] => [
    {
      name: STEPS[0].name,
      thought: STEPS[0].thinking[0],
      response: STEPS[0].responses[0],
      seconds: STEPS[0].min,
      done: true,
      replied: true,
    },
    {
      name: STEPS[1].name,
      thought: STEPS[1].thinking[0],
      response: STEPS[1].responses[0],
      seconds: STEPS[1].min,
      done: false,
      replied: false,
    },
  ];
</script>

<script lang="ts">
  let phase = $state<Phase>('steps');
  let entries = $state<Entry[]>(seed());
  let paused = $state(false);
  let hovering = $state(false);
  let focusing = $state(false);
  let notice = $state('');
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stage: 'idle' | 'working' | 'replying' | 'waiting' = 'working';
  let cursor = 1;

  const held = $derived(paused || hovering || focusing);

  const stop = () => {
    if (timer) {
      clearTimeout(timer);
      timer = undefined;
    }
  };

  const schedule = (fn: () => void, ms: number) => {
    stop();
    if (held) return;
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

  const play = (restart = false) => {
    stop();
    paused = false;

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

    if (restart) {
      phase = 'init';
      entries = [];
      cursor = 0;
      stage = 'idle';
    } else {
      phase = 'steps';
      entries = seed();
      cursor = 1;
      stage = 'working';
    }

    resume();
  };

  const onpause = () => {
    if (complete) return;
    paused = !paused;
    if (paused) {
      stop();
    } else if (!held) {
      resume();
    }
  };

  const onenter = () => {
    hovering = true;
    stop();
  };

  const onleave = () => {
    hovering = false;
    if (!held && !complete) resume();
  };

  const onfocusin = () => {
    focusing = true;
    stop();
  };

  const onfocusout = (event: FocusEvent) => {
    const frame = event.currentTarget as HTMLElement | null;
    if (frame && event.relatedTarget instanceof Node && frame.contains(event.relatedTarget)) return;
    focusing = false;
    if (!held && !complete) resume();
  };

  const onreplay = () => {
    play(true);
  };

  onMount(() => {
    play(false);
    return stop;
  });

  const complete = $derived(entries.length === STEPS.length && entries.every(entry => entry.replied));
  const total = $derived(entries.reduce((sum, entry) => (entry.done ? sum + entry.seconds : sum), 0));
  const active = $derived(entries.length);
  const discovered = $derived(phase === 'discovered' || phase === 'charter' || phase === 'steps');
  const chartered = $derived(phase === 'charter' || phase === 'steps');
</script>

<section
  class="visual"
  data-theme="dark"
  aria-label="Interactive workflow replay"
  onpointerenter={onenter}
  onpointerleave={onleave}
  onfocusin={onfocusin}
  onfocusout={onfocusout}
>
  <div class="frame">
    <div class="bar">
      <span class="title q-mono">lean/handoff</span>
      <div class="actions">
        <span class={['badge', { complete }]}>
          {complete ? `Done ${total}s` : paused ? 'Paused' : 'Running'}
        </span>
        {#if !complete}
          <button type="button" class="control" onclick={onpause}>
            {paused ? 'Resume' : 'Pause'}
          </button>
        {/if}
        <button type="button" class="control" onclick={onreplay}>Replay</button>
      </div>
    </div>

    <div class="screen">
      <div class="log">
        <div class="user">
          <span class="who">you</span>
          <span class="cmd">/qtm handoff the product design requirements</span>
        </div>

        {#if discovered}
          <div class="tool q-mono">
            <span class="tag">MCP</span>
            <span class="call">quantm.loops('handoff')</span>
            <span class="meta">lean/handoff, 30 ms</span>
          </div>
        {/if}

        {#if chartered}
          <div class="turn">
            <div class="tool q-mono">
              <span class="tag">MCP</span>
              <span class="call">quantm.leap('handoff')</span>
              <span class="meta">6 steps</span>
            </div>
            <div class="thought q-mono">steps: draft, lens, presets, references, checklist, finalize</div>
          </div>
        {/if}

        {#each entries as entry (entry.name)}
          <div class="turn">
            <div class={['step', 'q-mono', entry.done ? 'done' : 'running']}>
              <span class="glyph" aria-hidden="true">
                {entry.done ? '✓' : '▸'}
              </span>
              <span class="leap">quantm.leap('{entry.name}')</span>
              <span class="duration">
                {entry.done ? `done ${entry.seconds}s` : 'running…'}
              </span>
            </div>
            {#if !entry.replied}
              <div class="thought q-mono">
                {entry.thought}
              </div>
            {:else}
              <div class="response">
                <span class="dot" aria-hidden="true">●</span>
                <span>{entry.response}</span>
              </div>
            {/if}
          </div>
        {/each}

        <div class="cursor q-mono" aria-hidden="true">
          <span class="prompt">&gt;</span>
          <span class="q-cursor"></span>
        </div>
      </div>
    </div>

    <div class="foot q-mono">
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

<style lang="postcss">
  .visual {
    container: visual / inline-size;
    width: 100%;
  }

  .frame {
    background-color: var(--q-ground);
    color: var(--q-text);
    border: 1px solid var(--q-border-strong);
    border-radius: var(--q-r-lg);
    overflow: hidden;
  }

  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--q-space-sm);
    padding: var(--q-space-sm) var(--q-space-md);
    background-color: var(--q-surface);
    border-bottom: 1px solid var(--q-border);
  }

  .title {
    font-size: var(--q-fs-1);
    color: var(--q-text-muted);
    white-space: nowrap;
  }

  .actions {
    display: flex;
    align-items: center;
    gap: var(--q-space-xs);
  }

  .badge {
    display: inline-flex;
    align-items: center;
    height: var(--q-control-h-sm);
    padding: 0 var(--q-space-xs);
    border-radius: var(--q-r-sm);
    font-family: var(--q-font-sans);
    font-size: var(--q-fs-0);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    flex-shrink: 0;
    background-color: var(--q-status-warning-bg);
    color: var(--q-status-warning-text);

    &.complete {
      background-color: var(--q-status-live-bg);
      color: var(--q-status-live-text);
    }
  }

  .control {
    position: relative;
    height: var(--q-control-h-sm);
    padding: 0 var(--q-space-sm);
    border: 1px solid var(--q-border-strong);
    border-radius: var(--q-r-sm);
    background: transparent;
    color: var(--q-text-muted);
    font-family: var(--q-font-sans);
    font-size: var(--q-fs-0);
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
    transition:
      color var(--q-dur-fast) var(--q-ease),
      border-color var(--q-dur-fast) var(--q-ease);

    &::after {
      content: '';
      position: absolute;
      inset: -6px -4px;
    }

    &:hover {
      color: var(--q-text);
      border-color: var(--q-cyan-lift);
    }
  }

  .screen {
    position: relative;
    min-height: 25rem;
    padding: var(--q-space-md);
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
  }

  .log {
    display: flex;
    flex-direction: column;
    gap: var(--q-space-xs);
  }

  .user {
    display: flex;
    align-items: baseline;
    gap: var(--q-space-sm);
    padding: var(--q-space-xs) var(--q-space-sm);
    background-color: var(--q-surface-raised);
    border: 1px solid var(--q-border-strong);
    border-radius: var(--q-r-sm);
    animation: line-in var(--q-dur-move) var(--q-ease) both;
  }

  .who {
    font-family: var(--q-font-sans);
    font-size: var(--q-fs-0);
    font-weight: 600;
    color: var(--q-cyan-lift);
    flex-shrink: 0;
  }

  .cmd {
    font-size: var(--q-fs-1);
    line-height: var(--q-lh-1);
    font-weight: 600;
    color: var(--q-text);
  }

  .tool {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: baseline;
    gap: var(--q-space-xs);
    padding-left: var(--q-space-xs);
    font-size: var(--q-fs-1);
    line-height: var(--q-lh-1);
    color: var(--q-text-muted);
    animation: line-in var(--q-dur-move) var(--q-ease) both;
  }

  .tag {
    display: inline-flex;
    align-items: center;
    height: var(--q-lh-1);
    padding: 0 var(--q-space-2xs);
    border-radius: var(--q-r-sm);
    background-color: var(--q-surface-raised);
    border: 1px solid var(--q-border);
    color: var(--q-text);
    font-size: var(--q-fs-0);
    font-weight: 700;
  }

  .call {
    color: var(--q-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .meta {
    color: var(--q-text-muted);
    white-space: nowrap;
  }

  .turn {
    display: flex;
    flex-direction: column;
    gap: 2px;
    animation: line-in var(--q-dur-move) var(--q-ease) both;
  }

  .step {
    display: grid;
    grid-template-columns: 2ch minmax(0, 1fr) auto;
    align-items: baseline;
    gap: var(--q-space-xs);
    padding: 0 var(--q-space-xs);
    font-size: var(--q-fs-1);
    line-height: var(--q-lh-1);
    color: var(--q-text-muted);
    transition: color var(--q-dur-move) var(--q-ease);

    &.running {
      color: var(--q-cyan-lift);
    }

    &.done {
      .glyph,
      .duration {
        color: var(--q-cyan-lift);
        font-weight: 700;
      }
    }
  }

  .glyph {
    text-align: center;
  }

  .leap {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .duration {
    white-space: nowrap;
    text-align: right;
  }

  .thought {
    padding-left: calc(var(--q-space-sm) + 2ch);
    font-size: var(--q-fs-1);
    line-height: var(--q-lh-1);
    color: var(--q-text-muted);
  }

  .response {
    display: flex;
    align-items: baseline;
    gap: var(--q-space-xs);
    padding-left: var(--q-space-xs);
    font-size: var(--q-fs-1);
    line-height: var(--q-lh-1);
    font-weight: 500;
    color: var(--q-text);
    animation: line-in var(--q-dur-move) var(--q-ease) both;
  }

  .dot {
    color: var(--q-cyan-lift);
    font-size: var(--q-fs-0);
    line-height: var(--q-lh-1);
    flex-shrink: 0;
  }

  .cursor {
    display: flex;
    align-items: center;
    gap: var(--q-space-xs);
    padding-top: var(--q-space-2xs);
  }

  .prompt {
    color: var(--q-cyan-lift);
    font-weight: 700;
  }

  .foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--q-space-sm);
    padding: var(--q-space-xs) var(--q-space-md);
    background-color: var(--q-surface);
    border-top: 1px solid var(--q-border);
    font-size: var(--q-fs-0);
    color: var(--q-text-faint);
  }

  @keyframes line-in {
    from {
      opacity: 0;
      transform: translateY(var(--q-space-2xs));
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .user,
    .tool,
    .turn,
    .response {
      animation: none;
    }
  }
</style>
