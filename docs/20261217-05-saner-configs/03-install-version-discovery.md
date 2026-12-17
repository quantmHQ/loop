# Discovery: the install action leaves no marker

## Problem

The skill-based install splits the work in two: `npx -y --install` places the skills, and the setup skill (`qtm setup`) owns the rest — installing workflows, helping set up a project, and later pulling workflow updates. The installer's half of that handshake leaves no trace. Nothing on disk records that it ran, or at which version, and the skill's half has nothing to stand on.

## Evidence

- `apps/loop/src/install/` — no version reference exists in the installer, and the server entries it writes are unpinned (`plan.ts:35-39`); the version that performed an install is reconstructible only from npm metadata, never from the filesystem.
- `apps/loop/src/install/plan.ts:177-192` — the workflows copy is one action: any differing file conflicts, and a conflict skips the tree whole. One user edit among a hundred files freezes the other ninety-nine from ever updating.
- `apps/loop/src/tools/loop/entries.ts:44-50` — resolution prefers the project surface, then the user home, and never the bundle (`roots()`, `installed()`). Overrides are a designed capability: once workflows exist at `.agents/quantm`, the user can change any file and the engine serves the change.
- `.okfs/domains/install-experience.md` — "Updates are re-install: … there is no `--update`, no versioning, no override policy." The conflict rule protects an edit by sacrificing the update; with no record of the installing version, installer content and user content are indistinguishable.
- `apps/loop/src/install/sources.ts:33-48` — with default paths the installer writes no config file at all, so most installs leave not even an empty marker.

## Cost

Update cannot be built. The moment one user edits one workflow file, the tree is frozen: pull forward and the edit is destroyed, skip and the surface goes stale. Setup cannot tell a fresh repository from an installed one. Both failures are silent at the moment they matter.

## Root cause

The installer modeled its work as print output, not as state. It never recorded the action — what it wrote, and at which version — and the one durable, authored file that could carry the record was optional and, until this record, lived inside the never-edit directory.

## Direction

The config file records the install action: an `[install]` marker naming the installer version that last acted. The setup skill reads it as the baseline that separates installer content from user overrides — what makes a workflow update buildable where the domain records none exists.
