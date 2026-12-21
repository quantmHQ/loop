# Quantm

An agentic workflow engine for long-running workflows. Quantm turns an LLM's recency bias into a control mechanism: workflows run as loops, and the engine feeds the agent one step at a time, reorienting at every transition.

## What this plugin bundles

- **Skills** — discovered natively: `qtm` (routes work into loops; invoke at session start), `instruct` (rules for writing agent instructions), `krisp` (engineering-doc tone and fidelity conventions).
- **Subagent** — `agents/flywheel.md`, the vehicle that flies `agent`-kind loops.
- **Rule** — `rules/AGENTS.md`, an always-on guide block pointing the repository at `qtm`.
- **MCP server** — one stdio server, `npx -y @quantm.io/loop`, exposing the `loops` and `leap` engine tools. The server resolves project state from the workspace it is opened in.

## Install

```sh
agy plugin validate --strict ./quantm
agy plugin install ./quantm
```

Requires Node.js >= 20.19. After installing, run `qtm setup` inside a project to wire the workflows and the repository guide.

## Docs

- [Agent Plugins specification](https://agent-plugins.org/specification)
- [Build plugins for Antigravity](https://antigravity.google/docs/build-plugins/)
- [Quantm repository](https://github.com/quantmHQ/loop)
