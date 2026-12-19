# Design: the install marker

## Context

The install experience this record serves splits the work: `npx -y --install` places only the skills, and the setup skill installs the workflows and helps set up a project. The marker is the contract between those halves. This record designs the marker, not the skill.

## Contract

- The config file carries an `[install]` section. `version` holds the installer version at the moment `npx -y --install` acted. The installer writes it on every install and rewrites it on every later action it performs in that scope.
- The marker records an action, not configuration. The engine never consults it at runtime, humans do not edit it, and servers older than the key ignore it silently (`.okfs/domains/configuration.md:61`).
- Project scope stamps the project config (`quantm.toml` per `02`), user scope the user config; the existing merge order already resolves project over user.

## The version is the baseline

An npm version is immutable: the marked version stands in for the whole tree the installer wrote. Update reads three sides per workflow file — the disk, the marked bundle, the new bundle.

| Disk vs marked bundle | Verdict           | Action                         |
| --------------------- | ----------------- | ------------------------------ |
| equal                 | installer content | pull forward to the new bundle |
| differs               | user override     | keep, and report               |
| absent on disk        | new upstream      | install                        |

Without the marker the middle side is unknown, and "keep the user's changes" is indistinguishable from "keep a stale install". The marker retires the all-or-nothing conflict: one edited file lives beside updated neighbors.

## Alternatives

- Per-file hashes on disk: they describe content, not provenance — still no answer to what the installer wrote, at the cost of one generated file per artifact.
- No marker; update reinstalls everything: simplest, and it destroys exactly the overrides the resolution order exists to serve.

## Open questions

- The update command's name — `update` or `upgrade` — is undecided.
- Skills on update: the same three-way treatment, or clean reinstall. Skills are never user-edited by contract, which leans reinstall.
- Whether the marker needs more than `version` (timestamp, scope) — deferred until a consumer asks.
