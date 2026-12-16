# ADR-20261216-02: Loop bin shebang

Makes the published `loop` bin executable from the shell — `#!/usr/bin/env node` at byte 0 of the built entry.
Stages: diagnosis → changelog (executed 02)

| Document                           | Summary                                                                                                                                                |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [01-diagnosis.md](01-diagnosis.md) | Diagnosis: `npx @quantm.io/loop --install` dies before node starts — the published bin has no shebang, zsh falls back to parsing JS as shell, exit 2. |
| [02-changelog.md](02-changelog.md) | Changelog: shebang added to `apps/loop/src/main.ts`, survives the swc build at byte 0; shell exec of the bin verified; needs the next patch release.  |
