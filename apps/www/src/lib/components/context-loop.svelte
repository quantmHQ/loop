<script module lang="ts">
  import type { StageItem } from '../../routes/+page';

  interface Props {
    stages: StageItem[];
  }
</script>

<script lang="ts">
  let { stages }: Props = $props();
</script>

<section id="how-it-works" class="loop" aria-labelledby="loop-heading">
  <div class="head">
    <h2 id="loop-heading">How Quantm controls context</h2>
    <p>Upfront prompts fail for structural reasons. Quantm fixes all three inside one warm session.</p>
  </div>

  <ol>
    {#each stages as stage (stage.id)}
      <li class="row">
        <div class="copy">
          <h3>{stage.title}</h3>
          <p class="heading">{stage.heading}</p>
          <p class="problem">{stage.problem}</p>
          <p class="fix">{stage.fix}</p>
        </div>

        <div class="panel" data-theme="dark">
          <div class="bar q-mono">
            <span>{stage.terminal.title}</span>
            <span class="cmd">$ {stage.terminal.command}</span>
          </div>
          <div class="rows q-mono">
            {#each stage.terminal.rows as row (row.label)}
              <div class={['line', row.tone]}>
                <span class="label">{row.label}</span>
                <span class="state">{row.state}</span>
              </div>
            {/each}
          </div>
        </div>
      </li>
    {/each}
  </ol>
</section>

<style lang="postcss">
  .loop {
    margin-top: var(--q-section-s);
  }

  .head {
    margin-bottom: var(--q-space-2xl);

    h2 {
      margin: 0;
      font-size: clamp(2rem, 2.2vw + 1rem, 3.25rem);
      font-weight: 600;
      line-height: 1.08;
      letter-spacing: var(--q-tracking-tight);
      text-wrap: balance;
      color: var(--q-text);
      max-width: 24ch;
    }

    p {
      margin-top: var(--q-space-md);
      font-size: clamp(1.125rem, 0.35vw + 1rem, 1.3125rem);
      line-height: 1.45;
      color: var(--q-text-muted);
      max-width: 52ch;
    }
  }

  ol {
    list-style: none;
    margin: 0;
    padding: 0;
    counter-reset: stage;
  }

  .row {
    counter-increment: stage;
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    gap: var(--q-space-2xl);
    align-items: start;
    padding-block: var(--q-space-2xl);
    border-top: 1px solid var(--q-border);

    @media (max-width: 900px) {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--q-space-xl);
      padding-block: var(--q-space-xl);
    }
  }

  .copy {
    min-width: 0;

    h3 {
      display: flex;
      align-items: baseline;
      gap: var(--q-space-sm);
      margin: 0;
      font-size: clamp(1.25rem, 0.75vw + 0.875rem, 1.625rem);
      font-weight: 600;
      line-height: 1.25;
      color: var(--q-text);

      &::before {
        content: '0' counter(stage);
        font-family: var(--q-font-mono);
        font-size: var(--q-fs-1);
        font-weight: 700;
        color: var(--q-accent-text);
        font-variant-numeric: tabular-nums;
        flex-shrink: 0;
      }
    }
  }

  .heading {
    margin-top: var(--q-space-xs);
    font-size: clamp(1.125rem, 0.35vw + 1rem, 1.3125rem);
    font-weight: 500;
    line-height: 1.4;
    color: var(--q-text);
    max-width: 44ch;
  }

  .problem {
    margin-top: var(--q-space-md);
    font-size: var(--q-fs-3);
    line-height: var(--q-lh-3);
    color: var(--q-text-muted);
    max-width: 52ch;
  }

  .fix {
    margin-top: var(--q-space-sm);
    font-size: var(--q-fs-3);
    font-weight: 500;
    line-height: var(--q-lh-3);
    color: var(--q-text);
    max-width: 52ch;
  }

  .panel {
    background-color: var(--q-ground);
    color: var(--q-text);
    border: 1px solid var(--q-border-strong);
    border-radius: var(--q-r-md);
    overflow: hidden;
  }

  .bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--q-space-xs);
    padding: var(--q-space-sm) var(--q-space-md);
    background-color: var(--q-surface);
    border-bottom: 1px solid var(--q-border);
    font-size: var(--q-fs-1);
    color: var(--q-text-muted);
  }

  .cmd {
    color: var(--q-cyan-lift);
  }

  .rows {
    display: flex;
    flex-direction: column;
    padding: var(--q-space-md);
    gap: 0;
    font-size: var(--q-fs-1);
    line-height: var(--q-lh-2);
  }

  .line {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--q-space-xs) var(--q-space-md);
    padding-block: var(--q-space-sm);
    border-bottom: 1px solid var(--q-border);

    &:last-child {
      border-bottom: 0;
    }

    &.done {
      .label {
        color: var(--q-text);
      }

      .state {
        background-color: var(--q-status-success-bg);
        color: var(--q-status-success-text);
        font-weight: 700;
      }
    }

    &.active {
      .label {
        color: var(--q-text);
        font-weight: 600;
      }

      .state {
        background-color: var(--q-status-live-bg);
        color: var(--q-status-live-text);
        font-weight: 700;
      }
    }

    &.muted {
      .label,
      .state {
        color: var(--q-text-muted);
      }
    }
  }

  .state {
    display: inline-flex;
    align-items: center;
    min-height: var(--q-control-h-xs);
    padding: 0 var(--q-space-xs);
    border-radius: var(--q-r-sm);
    font-size: var(--q-fs-0);
  }
</style>
