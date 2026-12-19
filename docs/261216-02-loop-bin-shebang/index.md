# ADR-261216-02: Loop bin shebang

Makes the published `loop` bin executable from the shell — `#!/usr/bin/env node` at byte 0 of the built entry.
Stages: diagnosis → changelog (executed 02)

| Document                           | Summary                                                                                                                                                              |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-diagnosis.md](01-diagnosis.md) | `npx @quantm.io/loop --install` dies before node starts — the published bin has no shebang, so zsh parses JS as shell and exits 2.                                   |
| [02-changelog.md](02-changelog.md) | A shebang lands at byte 0 of `apps/loop/src/main.ts` and survives the swc build; shell exec of the bin is verified and ships with the next patch release.            |
