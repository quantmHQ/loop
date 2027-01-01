<script module lang="ts">
  import type { WorkflowItem } from '../../routes/+page';

  interface Props {
    items: WorkflowItem[];
  }
</script>

<script lang="ts">
  let { items }: Props = $props();
</script>

<section id="workflows" class="workflows" aria-labelledby="workflows-heading">
  <div class="head">
    <div>
      <h2 id="workflows-heading">Shipped workflows, plain markdown</h2>
      <p>Plain markdown loops in your repo with no Python DAGs or custom SDKs.</p>
    </div>
    <a class="link" href="/get-started">See all workflows</a>
  </div>

  <table>
    <thead>
      <tr>
        <th scope="col">Workflow</th>
        <th scope="col">Steps</th>
        <th scope="col">Purpose</th>
      </tr>
    </thead>
    <tbody>
      {#each items as wf (wf.name)}
        <tr>
          <th scope="row" class="q-mono">{wf.name}</th>
          <td data-label="Steps" class="steps q-mono">{wf.steps}</td>
          <td data-label="Purpose" class="purpose">{wf.purpose}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</section>

<style lang="postcss">
  .workflows {
    margin-top: var(--q-section-l);
  }

  .head {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    flex-wrap: wrap;
    gap: var(--q-space-lg);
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

  .link {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    font-size: var(--q-fs-3);
    font-weight: 600;
    color: var(--q-accent-text);
    text-decoration: underline;
    text-decoration-color: var(--q-accent);
    text-decoration-thickness: 2px;
    text-underline-offset: 4px;
    white-space: nowrap;

    &:hover {
      color: var(--q-text);
    }
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--q-fs-3);
    line-height: var(--q-lh-2);

    th,
    td {
      padding: var(--q-space-md) var(--q-space-sm);
      border-bottom: 1px solid var(--q-border);
      text-align: left;
      vertical-align: top;
    }

    thead th {
      font-family: var(--q-font-sans);
      font-size: var(--q-fs-1);
      font-weight: 600;
      color: var(--q-text-faint);
      white-space: nowrap;
      border-bottom: 1px solid var(--q-border-strong);
    }

    thead th:first-child,
    tbody th {
      padding-left: 0;
    }

    tbody th {
      font-weight: 700;
      color: var(--q-text);
      white-space: nowrap;
    }

    @media (max-width: 768px) {
      display: block;

      thead {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      tbody,
      tr,
      th,
      td {
        display: block;
      }

      tr {
        padding-block: var(--q-space-md);
        border-bottom: 1px solid var(--q-border);
      }

      th,
      td {
        padding: 0;
        border: 0;
      }

      td::before {
        content: attr(data-label);
        display: block;
        font-family: var(--q-font-sans);
        font-size: var(--q-fs-0);
        font-weight: 600;
        color: var(--q-text-faint);
      }
    }
  }

  .steps {
    font-size: var(--q-fs-1);
    color: var(--q-accent-text);
    white-space: nowrap;

    @media (max-width: 768px) {
      margin-top: var(--q-space-xs);
      white-space: normal;
    }
  }

  .purpose {
    color: var(--q-text-muted);

    @media (max-width: 768px) {
      margin-top: var(--q-space-xs);
    }
  }
</style>
