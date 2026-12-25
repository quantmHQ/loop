# Quantm

<!-- quantm:begin -->

This project uses QuantmLoops, an AI workflow engine backed by Quantm's MCP server.

- workflow (check `loops` before starting multi-step tasks)
  - `loops`: search available workflows
  - `leap`: enter a workflow or jump steps
- skills
  - `qtm`: engine helper (usually human-invoked; only run if requested)
  - `instruct`: load when delegating tasks or writing prompts
  - `krisp`: load when writing or reviewing engineering docs (tone & fidelity filter)
- knowledge base (BM25-indexed: query with keywords, not full sentences)
  - explore (check before assuming domain rules or architecture)
    - `okf`: distilled product/domain facts (read-only; query via `okf.search`)
    - `docs`: ADRs, design docs, SDLC specs (query via `docs.search`)
  - authoring (`docs` only)
    - load `krisp` first, then claim an ID via `docs.next()` before writing
    - immutable once finalized; supersede with a new doc instead of editing
    - never use `docs` as task trackers or workflow state

<!-- quantm:end -->

Quantm is a workflow engine in an MCP. It turns LLMs' recency bias into a control mechanism: agents drift in long sessions because instructions arrive all at once, so the engine hides future steps and feeds them one at a time. With the context blind to what comes next, every transition becomes a chance to reorient, filter, and reteach.

It targets five failure modes: cold starts, lossy compaction, context rot, context gravity, and prompt gaming.

This repository is that product's source, developed and dogfooded on flywheel. The control plane is `apps/loop/src/` — the MCP server, named `quantm`. The `flywheel` agent flies the loops, and local developer tools are configured to use the running server. Route loop and workflow work through `qtm`.

## Repository layout

- `apps/loop/` — `@quantm.io/loop`, the only project in the workspace
  - `src/core/` — prompt compilation and the BM25-style ranker
  - `src/tools/` — the MCP surfaces: `loop` (engine), `docs` (ADR records), `okf` (knowledge store)
  - `src/install/`, `src/dx/` — installer; `src/dx/sync.ts` is the one dx surface: dev sync down, loopback up, `status`
  - `src/prompts/` — the bundle: `_os/` shared runtime fragments, `agents/` flywheel templates, `skills/`, `workflows/`
- `.agents/skills/` — installed skills (`instruct`, `qtm`) and project-only skills (`standards`, `typescript`)
- `.agents/quantm/workflows/` — installed workflows; the first template-resolution root
- `.okfs/` — OKF knowledge store: `concepts/`, `domains/`, `curator.md`, `index.md`, `log.md`
- `docs/` — ADR records, named `<date>-<sequence>-<slug>/`

## Development workflows

The repo is built with its own product. Deterministic work flies `lean`; agentic work flies `core`.

- `lean` — deterministic code changes. `code` keeps the surface area minimal; `bugfix` runs one diagnosis flow: record, trace, reproduce, diagnose, write, format.
- `core` — the writing loop for agentic systems: `spec`, `charter`, `step`, `lint`, and `refine`. It interviews, redraws the picture after every answer, and writes the charter and one page per step.
- `okf` — the knowledge graph: `classify`, `compiler`, `concepts`, `distill`, `domains`, `indexer`, `lint`, `specs`. It compiles ADR records into OKF; a human signs off and classifies.
- `adrs` — product memory: `from-context` summarizes the context on a given lens.
- `lab` — experiments: one worker flow — observe, transform, report.

## Two disciplines

The product works on two kinds of discipline: building deterministic systems and building agentic systems. Each has its own rules.

### Deterministic systems

Code is edited after loading the `standards` and `typescript` skills. The hat is `balls`, and it is imperative: every prompt written must qualify balls.

#### Scope & Design (Strict YAGNI)

- **Zero speculative code**: Write only what is strictly required for the immediate task. Never add code for hypothetical futures, symmetry, or "just in case."
- **Traceable constructs (Valid consumers only)**: Every function, type, or schema change must terminate in an external consumer. A **valid consumer** is strictly:
  1. Pre-existing code that requires this change to work, or
  2. A behavior explicitly mandated by the driving task or upstream caller.

  Imports, sibling helpers created in the same turn, speculative schema fields, and self-referential callers are scaffolding—not consumers.

  _The Litmus Test_: If deleting your new construct only breaks other code you wrote in this same turn, you have built a self-justifying island. Delete it.

- **Single Source of Truth**: Identify the authoritative owner of every piece of data. Never duplicate or cache state in data structures unless explicitly requested; compute at the point of use.
- **Lightest construct wins**: Prefer a primitive over an object, an inline calculation over a helper, and a function over a class. Avoid adding boilerplate or layers of indirection.

#### Constraints & Dependencies

- **No unrequested tests or tooling**: Do not introduce tests, test runners, linters, or formatting scripts unless explicitly asked.
- **Low dependency footprint**: Favor standard libraries and existing project utilities. Do not install new third-party dependencies without explicit approval and justification.
- **Preserve public APIs**: Avoid breaking existing interfaces or signatures unless the user explicitly requested a breaking change.
- **Single Responsibility**: Keep new functions small, focused on one task, and colocated near the code that uses them.

### Agentic systems

Prompts are edited after loading the `instruct` skill.

Prompts are load-bearing and forward-looking. There is no room for defensive programming: do not teach reactive prompts or account for failure modes. Hard constraints and learned failures go into `forbidden`; otherwise teach what to do and show the larger picture.

Never treat fellow agents as idiots. Never reiterate an instruction to add your own framing.

## Working agreements

The seed is the single truth; derived content is build output, never a committed copy. `.agents/skills/`, `.opencode/agents/flywheel.md`, and `.agents/plugins/quantm` are committed links into `apps/loop/dist/` — never hand-edit them. The one writer per edge lives in `apps/loop/src/dx/sync.ts`.

```text
apps/loop/src/prompts/skills  --pnpm nx build (renders)-->  apps/loop/dist/skills  ←links-- .agents/skills
.agents/quantm/workflows      --pnpm nx loopback @quantm.io/loop-->  apps/loop/src/prompts/workflows
```

- Dependencies in, serve (or build) up, links resolve. `nx serve` re-renders while working; `nx build` produces the complete `apps/loop/dist` — the compiled package, the rendered skills, the agent, and the plugin mirror.
- Worktrees go through `wt`: `wt switch <name> -y --no-cd --format json`, adding `--create --base @` to create. `pnpm run worktree:ready` makes a worktree ready — dependencies in, dist built, the agent link resolving — and `wt` runs it as its `pre-start` hook (`.config/wt.toml`) at creation. A session moves only into a ready worktree, into the path `wt` printed.
- Workflows flow up. Flywheel authors and refines the live workflows in `.agents/quantm/workflows/`; the seed at `apps/loop/src/prompts/workflows/` is never hand-edited. Loopback never runs before an eval, and an eval is only sanctioned by a human — it is long and expensive. Loopback overwrites without a conflict check; git is the only undo.
- The manifest stamps committed surfaces only — the workflows up-edge. A commit touching `apps/loop/src/prompts/workflows/**` must carry manifest entries for the files it changes.
- `pnpm nx sync-status @quantm.io/loop` answers what's where: files pending promotion (live ≠ seed), render freshness at the build location, link health, manifest coverage (seed files with no entry), plugin presence. Seed workflow files read `unstamped` until the next sanctioned promotion stamps them — the pre-manifest backlog, not a defect.
- The manifest records hashes only; it never mediates conflicts — git remains the only undo.
- `standards` and `typescript` have no bundle source; they are edited in place at `.agents/skills/`.
