# Design: the sync dx

## Context

The repository runs two planes: the control plane (`apps/loop/src/*.ts`) and the prompt plane (`apps/loop/src/prompts/` — skills, agents, workflows). The sync contract between them and the installed surfaces is settled:

- Skills and the flywheel agent sync **down**, rendered, always overwrite — the installed copy must be the rendered whole because skills embed the OS runtime ([261212-01](../261212-01-opencode-sync/01-brief.md), [06-dev-sync-retrospective](../261215-02-cmds-tools-dir/06-dev-sync-retrospective.md)).
- Workflows live in the installed tree (`.agents/quantm/workflows`) — the same surface users author in — and ship back to the seed (`src/prompts/workflows`) only through `loopback`, gated by a human-sanctioned eval ([06-dev-sync-retrospective](../261215-02-cmds-tools-dir/06-dev-sync-retrospective.md), [07-dev-sync-reversal-changelog](../261215-02-cmds-tools-dir/07-dev-sync-reversal-changelog.md)).

The pain is not the contract; it is that the contract is prose. Three incidents name the cost:

- The forward sync grew a workflows branch and overwrote live workflow edits on every skills sync — the direction the design never named, recorded and reversed in [06](../261215-02-cmds-tools-dir/06-dev-sync-retrospective.md) and [07](../261215-02-cmds-tools-dir/07-dev-sync-reversal-changelog.md).
- [fa9dd80](https://github.com/quantmHQ/loop/commit/fa9dd80) wrote the seed directly and shipped broken include paths into both workflow surfaces; [bcd7b99](https://github.com/quantmHQ/loop/commit/bcd7b99) repaired them. A test run caught it — no mechanism did.
- The seed's lag behind the live tree between promotions is unobservable: nothing reports what is pending promotion, so drift surfaces only as breakage.

A third surface is about to join: the Antigravity plugin ([261217-06](../261217-06-antigravity-mcp/index.md)), with no declared writer and the same content the seed already holds.

## Decision

- Decision: the contract stands — directions, truths, and the eval gate are unchanged. What changes is enforcement: every sync act becomes mechanical, stamped, and reportable.
- Decision: one dx surface. `apps/loop/src/dx/sync.ts` declares the surfaces and directions as data; `opencode.ts` and `loopback.ts` fold into it. The nx targets remain the interface, `cache: false` and `cwd: {workspaceRoot}` ([261212-01](../261212-01-opencode-sync/02-plan.md)).
- Decision: a committed sync manifest. Every sync act stamps source→destination content hashes into the manifest; provenance becomes checkable. A commit touching `src/prompts/workflows/**` whose files carry no manifest entry is a violation CI can name.
- Decision: a status report answers "what's where" in one command: files pending promotion (live ≠ seed), rendered-skill freshness, plugin assembly state.
- Decision: the Antigravity plugin is a release-channel mirror. It assembles from the seed at release — `mcp.json` pointing at the published npm package, version from the release flow — never from the live tree ([261217-06](../261217-06-antigravity-mcp/index.md)).

## The pipeline

```
.agents/quantm/workflows   live tree — users and flywheel author here
        │  promote (eval-gated)
        ▼
src/prompts/               seed — the release artifact, written only by promotion
        │  sync (manifest-stamped)
        ├── dist/                 npm package — npx -y @quantm.io/loop
        ├── .agents/skills/       rendered copy — the repo's runtime
        └── apps/loop/plugin/     Antigravity plugin → 261217-06
```

One truth per artifact, one writer per edge, and the manifest as the record of every edge traversal.

## Surfaces

| Surface                                           | Direction      | Source    | Gate                   |
| ------------------------------------------------- | -------------- | --------- | ---------------------- |
| `.agents/skills/`, `.opencode/agents/flywheel.md` | down, rendered | seed      | none — mechanical      |
| `src/prompts/workflows/`                          | up, as-is      | live tree | eval, human-sanctioned |
| `apps/loop/plugin/`                               | assemble       | seed      | release                |
| `dist/`                                           | build          | seed      | release                |

## Boundaries

- No engine change. Nunjucks stays the workflow authoring language; reducing it changes what users can author, which is a product decision this design does not make.
- No truth flip. The installed tree remains the workflows' authoring home; dogfood parity with the user surface holds ([06-dev-sync-retrospective](../261215-02-cmds-tools-dir/06-dev-sync-retrospective.md)).
- The eval gate stays at promotion, where shipping quality is decided.
- The manifest records hashes only. It never mediates conflicts — git remains the only undo ([261212-01](../261212-01-opencode-sync/03-changelog.md)).

## Open questions

- The manifest check's enforcement point — commit hook versus CI — is unsettled. CI names violations to the author; a hook prevents them. Decides with the repository's CI shape.
