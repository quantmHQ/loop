Since everybody on my timeline appears to be playing with agentic loops, here is my attempt: a framework that makes it easy to build agentic loops.

It is designed to address common failure modes:

- **Cold starts.** Every new session rebuilds context from scratch.
- **Lossy compaction.** Compaction follows generic harness rules, not what the job needs, so load-bearing facts drop.
- **Context rot.** The longer a session runs, the more noise it holds; the agent drifts off task, then hallucinates.
- **Context gravity.** LLMs don't know when to stop. Output grows, and the growth feeds the rot downstream.
- **Prompt gaming.** Given a long step-by-step prompt, agents skip ahead, rush, and optimize for completing steps instead of solving the problem.

It started with a simple question. **"can I automate myself (sans the abuse :P)?".** i.e. turn-by-turn i can coarse correct, for agents, i can steer. I initially wrote this as an OpenCode plugin. After early success, I shared it with my team and it was quickly adopted. Now I am rewrote this as an MCP and now turning it into an open-source package.

Quantm, a workflow engine in an MCP, turns LLMs' recency bias into a control mechanism. Agents drift in long sessions because instructions arrive all at once. The engine hides future steps and feeds them one at a time. With the context blind to what comes next, every transition becomes a chance to reorient, filter, and reteach.

Fly one of the shipped workflows and watch the engine keep the work on track.

```sh
npx -y @quantm.io/loop@latest --install
```

### Shipped Workflows

Quantm ships preloaded with workflows:

- **Clean product memory.** Every step records only how the product changed, stripped of process machinery, into ADR records. Later steps query only what they need over a BM25-style index.
- **OKF compilation.** A separate compiler turns those records into an [Open Knowledge Format (OKF)](https://github.com/open-knowledge-format/open-knowledge-format) knowledge graph. Compilation needs a human: you sign off and classify, because the knowledge graph exists for you to better arrange.
- **OKF backed SDLC.** Every workflow grounds its changes in the product knowledge and the conventions your team already works with.
- **Write your own.** A workflow creator loop interviews you and writes new workflows end to end: the charter, one page per step, and a lint pass.

### Roadmap

- **More workflows.** Cleanup of the internal workflows, shipped as starters.
- **GUI.** See where your workflows are at. Still designing what works while keeping it lightweight.
- **Cross-harness support.** Some models are good at one thing and lack in others; providers subsidize their own harnesses. Internally I had success with herdr, still working out the right control plane.
- **Remote agents.** Run from everywhere, across harnesses. Still evaluating herdr or rex; tied to cross-harness support.
- **Decision Models.** Whle decision models do provide value, I am yet to figure out a configuration knob for it in the MCP.

Would love to hear how you guys are automating yourselves and what your workflow needs are.
