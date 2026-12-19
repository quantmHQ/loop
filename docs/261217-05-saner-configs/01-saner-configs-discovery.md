# Discovery: the authored config file lives in the generated `.agents/` directory

## Problem

`config.toml` is the one file a repository author is supposed to hand-edit. Its home is `<root>/.agents/quantm/config.toml` or `~/.agents/quantm/config.toml`.

`.agents/` is generated territory. Skills sync down through `pnpm nx opencode @quantm.io/loop`; workflows loop back up through `pnpm nx loopback @quantm.io/loop`. The working agreements rule both installed surfaces "generated; never hand-edit them".

The config file participates in neither sync. Authored state sits inside the directory those rules declare untouchable.

## Evidence

| Anchor                                                                 | Observation                                                                                                                                                                |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/loop/src/config.ts:46`                                           | `AGENT = join('.agents', 'quantm')` serves two roles: discovery marker (`locate`, `config.ts:53-60`) and the config file's directory (`config.ts:127-130`).                |
| `apps/loop/src/install/run.ts:80`, `apps/loop/src/install/plan.ts:165` | The installer writes `config.toml` at the same path.                                                                                                                       |
| `.okfs/domains/configuration.md:61`                                    | This repository commits no config file; the defaults fit it. The cost falls entirely on the next adopter.                                                                  |
| Adopter ergonomics                                                     | Comparators put authored config at the repo root: `nx.json`, `turbo.json`, `biome.json`. Nothing at a quantm adopter's root says quantm is present or where its knobs are. |
| `apps/loop/src/config.ts:127`                                          | `userDir = join(home, AGENT)` gives the user-scope file the same defect: `~/.agents` is generated territory too.                                                           |

## Cost

The file is found at two moments. Adoption: a differently shaped repository writes a config to fit its layout. Debugging: "why is it reading records from there".

Both moments start at the repo root. Both currently end in documentation instead of the filesystem. The cost never shows up in this repository, because this repository needs no config file; every future adopter pays it.

## Root cause

ADR-261210-02 placed the file inside the agent directory because discovery already keyed on `.agents/quantm/`. The file inherited the marker's home. The placement was never weighed against the hand-edit contract the working agreements impose on the same directory.

## Direction

Move the authored file out of `.agents/`: project config to `quantm.toml` at the discovered project root, user config to a standard user-config location. Discovery, merge order, keys, and error policy are not part of the defect.

Designed in `02-saner-configs-design.md`.

## References

- ADR-261210-02 (`docs/261210-02-custom-config/`) — introduced the config file and its agent-directory home.
- `.okfs/domains/configuration.md` — the configuration domain record.
