# Design: config moves to quantm.toml

## Decisions

- Project config: `<root>/quantm.toml`.
- The project root is still discovered by walking up for `.agents/quantm/`. `quantm.toml` is not a second marker; `.agents/quantm/` remains the only marker and the artifact home.
- With no marker ancestor, the root falls back to cwd, and the project file is `<cwd>/quantm.toml`.
- User config: `~/.config/quantm/config.toml`. `~/.agents` stays installer-owned.
- Format pairing: `quantm.toml` outranks `quantm.yaml` and shadows it, same as today's `config.toml` over `config.yaml`.
- Merge order unchanged: user file first, project deep-merges over it, per key the project wins.
- Path resolution unchanged: project paths resolve against the root, user paths against `$HOME`.
- Keys and error policy unchanged: the six-key table stands; bad values warn, name file and key, and drop the field.
- Choice: no read fallback for the old paths. Assumption: no file exists at them anywhere — this repository is the only one carrying quantm artifacts and commits no config file.
- If that assumption breaks, a warn-once fallback ships for one release, then is cut.

## Change surface

| Site                                                                    | Change                                                                                                                                                                                            |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/loop/src/config.ts:127-130`                                       | Read call sites become `read(root, 'quantm', warn)` for the project and `read(join(home, '.config', 'quantm'), 'config', warn)` for the user. `AGENT` keeps its marker role inside `locate` only. |
| `apps/loop/src/install/run.ts:80`                                       | Write target becomes `<root>/quantm.toml`.                                                                                                                                                        |
| `apps/loop/src/install/plan.ts:165`                                     | Write target becomes `<root>/quantm.toml`.                                                                                                                                                        |
| `apps/loop/src/config.spec.ts`                                          | Fixtures write the new locations; the outranking case (spec line 161) moves with them.                                                                                                            |
| `.okfs/domains/configuration.md`, `.okfs/domains/install-experience.md` | Domain rows updated through the okf workflow after signoff.                                                                                                                                       |

## Hypotheses and trade-offs

- Hypothesis: adopters look at the repo root first, so the move converts "read the docs to find the knob" into "look at the root". Unvalidated; the first external adoption is the test.
- Choice: accept the stale-file trade-off. Uninstall is no longer one `rm -rf .agents/quantm`; a stale `quantm.toml` remains. The installer that writes the file can remove it.
- Choice: accept the root clutter. One file, earned per tool (`nx.json`, `turbo.json`, `biome.json`); a visible `quantm.toml` doubles as the adoption signal.
- Non-goals: no key renames, no config API, no environment layering, no additional formats.

## References

- ADR-261210-02 (`docs/261210-02-custom-config/`) — introduced `config.toml` and the discovery rule this record amends.
- `apps/loop/src/core/datafile.ts:20-25` — the toml-over-yaml shadow rule.
- `.okfs/domains/configuration.md` — configuration keys table and precedence record.
