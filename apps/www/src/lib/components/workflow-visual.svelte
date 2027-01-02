<script module lang="ts">
  import { onMount } from 'svelte';

  type Phase = 'typing' | 'init' | 'discovered' | 'charter' | 'steps';

  const PROMPT = '/qtm handoff the product design requirements';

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
    revealed: number;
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

  const sample = (step: Step): Entry => {
    const thought = step.thinking[rand(0, step.thinking.length - 1)];
    return {
      name: step.name,
      thought,
      revealed: 0,
      response: step.responses[rand(0, step.responses.length - 1)],
      seconds: rand(step.min, step.max),
      done: false,
      replied: false,
    };
  };

  const seed = (): Entry[] => [
    {
      name: STEPS[0].name,
      thought: STEPS[0].thinking[0],
      revealed: STEPS[0].thinking[0].length,
      response: STEPS[0].responses[0],
      seconds: STEPS[0].min,
      done: true,
      replied: true,
    },
    {
      name: STEPS[1].name,
      thought: STEPS[1].thinking[0],
      revealed: STEPS[1].thinking[0].length,
      response: STEPS[1].responses[0],
      seconds: STEPS[1].min,
      done: false,
      replied: false,
    },
  ];
</script>

<script lang="ts">
  let phase = $state<Phase>('steps');
  let typed = $state(PROMPT.length);
  let entries = $state<Entry[]>(seed());
  let paused = $state(false);
  let hovering = $state(false);
  let focusing = $state(false);
  let notice = $state('');
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stage: 'idle' | 'working' | 'replying' | 'waiting' = 'working';
  let cursor = 1;
  let duration = 1100;
  let pinned = true;
  let scrolled = $state(false);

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
    duration = rand(750, 1500);
    entries = [...entries, sample(STEPS[idx])];
    resume();
  };

  const resume = () => {
    if (phase === 'typing') {
      if (typed < PROMPT.length) {
        schedule(() => {
          typed += 1;
          resume();
        }, 22);
        return;
      }
      phase = 'discovered';
      resume();
      return;
    }
    if (phase === 'init') {
      schedule(
        () => {
          phase = 'discovered';
          resume();
        },
        rand(260, 420),
      );
      return;
    }
    if (phase === 'discovered') {
      schedule(
        () => {
          phase = 'charter';
          resume();
        },
        rand(320, 480),
      );
      return;
    }
    if (phase === 'charter') {
      schedule(
        () => {
          phase = 'steps';
          advance(0);
        },
        rand(360, 540),
      );
      return;
    }
    const idx = cursor;
    const current = entries[idx];
    if (stage === 'working' && current) {
      if (current.revealed < current.thought.length) {
        const chunk = 2;
        const ticks = Math.max(1, Math.ceil(current.thought.length / chunk));
        const interval = Math.max(16, Math.round(duration / ticks));
        schedule(() => {
          entries = entries.map((entry, i) =>
            i === idx ? { ...entry, revealed: Math.min(entry.thought.length, entry.revealed + chunk) } : entry,
          );
          resume();
        }, interval);
        return;
      }

      schedule(
        () => {
          entries = entries.map((entry, i) => (i === idx ? { ...entry, done: true } : entry));
          stage = 'replying';
          resume();
        },
        rand(120, 240),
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
        rand(160, 280),
      );
      return;
    }
    if (stage === 'waiting') {
      schedule(() => advance(idx + 1), rand(320, 560));
    }
  };

  const play = (restart = false) => {
    stop();
    paused = false;
    pinned = true;

    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      phase = 'steps';
      typed = PROMPT.length;
      entries = STEPS.map(item => ({
        name: item.name,
        thought: item.thinking[0],
        revealed: item.thinking[0].length,
        response: item.responses[0],
        seconds: item.min,
        done: true,
        replied: true,
      }));
      notice = `Static replay updated (${total}s across 6 steps).`;
      return;
    }

    if (restart) {
      phase = 'typing';
      typed = 0;
      entries = [];
      cursor = 0;
      stage = 'idle';
    } else {
      phase = 'steps';
      typed = PROMPT.length;
      duration = rand(750, 1500);
      entries = [
        { ...sample(STEPS[0]), revealed: STEPS[0].thinking[0].length, done: true, replied: true },
        sample(STEPS[1]),
      ];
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

  const onscroll = (event: UIEvent) => {
    const node = event.currentTarget as HTMLElement;
    pinned = node.scrollHeight - node.scrollTop - node.clientHeight < 24;
    scrolled = node.scrollTop > 2;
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
  const snapshot = $derived(
    `${phase}:${typed}:${entries.map(entry => `${entry.revealed}:${entry.done}:${entry.replied}`).join(',')}`,
  );

  const follow = (node: HTMLElement) => {
    if (snapshot && pinned) {
      node.scrollTop = node.scrollHeight;
    }
    scrolled = node.scrollTop > 2;
  };
</script>

<section class="visual" data-theme="dark" aria-label="Interactive workflow replay">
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

    <div
      class={['screen', { scrolled }]}
      {@attach follow}
      role="region"
      aria-label="Workflow output"
      {onscroll}
      onpointerenter={onenter}
      onpointerleave={onleave}
      {onfocusin}
      {onfocusout}
    >
      <div class="log">
        <div class="user">
          <span class="cmd">
            {PROMPT.slice(0, typed)}{#if phase === 'typing'}<span class="q-cursor" aria-hidden="true"></span>{/if}
          </span>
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
            <div class="thought q-mono">
              {entry.thought.slice(0, entry.revealed)}
            </div>
            {#if entry.replied}
              <div class="response">
                <span class="dot" aria-hidden="true">●</span>
                <span>{entry.response}</span>
              </div>
            {/if}
          </div>
        {/each}

        {#if phase !== 'typing'}
          <div class="cursor q-mono" aria-hidden="true">
            <span class="prompt">&gt;</span>
            <span class="q-cursor"></span>
          </div>
        {/if}
      </div>
    </div>

    <div class="foot q-mono">
      <span>
        {#if complete}
          6/6 steps disclosed, 0 lookahead leaked
        {:else if active > 0}
          step {active} in focus, future steps hidden
        {:else if phase === 'typing'}
          typing prompt…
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
    height: 25rem;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: var(--q-border-strong) transparent;
    padding: var(--q-space-md);
    display: flex;
    flex-direction: column;

    &.scrolled {
      mask-image: linear-gradient(to bottom, transparent 0, #000 28px, #000 100%);
    }
  }

  .log {
    margin-top: auto;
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

  .cmd {
    min-height: var(--q-lh-1);
    font-size: var(--q-fs-1);
    line-height: var(--q-lh-1);
    font-weight: 600;
    color: var(--q-text);

    .q-cursor {
      display: inline-block;
      vertical-align: text-bottom;
      margin-left: 2px;
      animation: none;
    }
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

      .duration {
        animation: running-blink 1s ease-in-out infinite;
      }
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

  @keyframes running-blink {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.35;
    }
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

  @container visual (max-width: 440px) {
    .call,
    .leap {
      white-space: normal;
      overflow-wrap: anywhere;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .step.running .duration {
      animation: none;
    }

    .user,
    .tool,
    .turn,
    .response {
      animation: none;
    }
  }
</style>
