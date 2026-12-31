# Phase 02: Publish context-engineering homepage with live workflow replay and early-access footer

## What changed

- `apps/www/src/lib/components/header.svelte` — Updated navigation links to `quantm_`, `How it works` (`/#how-it-works`), `Workflows` (`/#workflows`), `Flight record` (`/flight-record`), `Docs` (`/get-started`), `GitHub`, `Discord`, and `X`, with single-row mobile navigation.
- `apps/www/src/lib/components/install.svelte` — Added the shared `$ npx -y @quantm.io/loop@latest --install` command row and clipboard copy action.
- `apps/www/src/lib/components/workflow-visual.svelte` — Added the bottom-up hero terminal replay showing `/qtm handoff`, `quantm.loops('handoff')` (`30 ms`), `quantm.leap('handoff')` (`charter loaded`), and six progressive `quantm.leap()` steps with active thinking, agent response lines, `Pause`/`Resume`, `Replay`, and `prefers-reduced-motion` support.
- `apps/www/src/lib/components/hero.svelte` — Wired the `06-home.md` hero copy, `<Install />`, `Explore Workflows` CTA (`/#workflows`), harness caption, and `<WorkflowVisual />`.
- `apps/www/src/lib/components/stats.svelte` — Added the four-metric benchmark strip (`97%`, `80%`, `<300µs`, `4.5×`).
- `apps/www/src/lib/components/feature/types.ts` — Added `id`, optional `link` (`FeatureLink`), and `Visual = Component<Record<string, never>>` to `FeatureData`.
- `apps/www/src/lib/components/feature/feature.svelte` — Switched root element to `<section>` with optional `id` anchor.
- `apps/www/src/lib/components/feature/feature-list.svelte` — Added inline markup rendering for highlight descriptions and optional action links (`See all workflows`).
- `apps/www/src/lib/illustrations/card.svelte` — Added the shared schematic card frame for the seven framework visuals.
- `apps/www/src/lib/illustrations/{disclosure,first-principles,alignment,enrichment,policy,batteries,harnesses}-{icon,image}.svelte` — Added seven Midnight Navy icons and schematic visuals matching the seven framework blocks.
- `apps/www/src/lib/illustrations/index.ts` — Registered the seven framework icon/visual pairs and removed the nine legacy SRE illustration exports.
- `apps/www/src/routes/data.json` — Replaced copy with `06-home.md` hero, stats strip, and seven framework blocks, including the inline `Open Knowledge Format (OKF)` link to `https://github.com/GoogleCloudPlatform/open-knowledge-format`.
- `apps/www/src/routes/+page.ts` — Updated loader return shape and metadata (`hero`, `stats`, `features`, `title`, `description`).
- `apps/www/src/routes/+page.svelte` — Rendered `<Hero />`, `<Stats />`, and seven alternating `<Feature />` blocks.
- `apps/www/src/routes/landing.css` — Added Midnight Navy `postcss-nested` styles for `.hero`, `.visual`, `.stats`, `.feature`, `.featurelist`, and `.card`.
- `apps/www/src/lib/components/footer.svelte` — Updated copy to the early-access visual-builder and multi-harness message while preserving the `#join-waitlist` signup form, and added vertical `Product` and `Community` navigation columns.
- `apps/www/src/lib/illustrations/{hero-image,changeset--*,immutable-infra--*,merge-queue--*,progressive-rollouts--*}.svelte` — Removed the nine legacy SRE illustration components with no remaining consumers.

## Decisions

- Hero visual replacement: Replaced the static hero illustration with `<WorkflowVisual />` inside `<section class="visual" data-theme="dark">` to demonstrate progressive step disclosure and three distinct harness text treatments while keeping Midnight Navy semantic tokens.
- Root-layout chrome: Updated `header.svelte` and `footer.svelte` in `+layout.svelte`, which propagates navigation and the early-access footer to all `apps/www` routes.
- Kept targets without prior labels: Wired `Explore Workflows` to `/#workflows` and `See all workflows` to `/get-started` because neither label existed in `apps/www/src` at `HEAD`.
- Footer steering override: Kept the `https://quantm.io` two-column footer card layout (`#join-waitlist` on the left, `Product` and `Community` vertical menus on the right) with the operator-steered early-access copy instead of `06-home.md` footer prose and install block.

## Out-of-set ledger

- `apps/www/src/lib/components/install.svelte` — Extracted to share command display and clipboard copy logic for `hero.svelte`.
- `apps/www/src/lib/illustrations/card.svelte` — Extracted to share card chrome across the seven framework visuals.
- `apps/www/src/lib/illustrations/{disclosure,first-principles,alignment,enrichment,policy,batteries,harnesses}-*` — Added to supply icons and visuals for all seven blocks; deleted the nine unreferenced legacy SRE illustrations.
