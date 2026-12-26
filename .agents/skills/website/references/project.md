# Project Structure

## Directory Layout

```text
src/
  app.css          — App-local CSS rules; design tokens and theme live in @quantm.io/ui
  app.d.ts         — Type declarations
  app.html         — HTML shell template
  hooks.client.ts  — Client-side hooks
  lib/
    fns/           — Pure utility functions
    types/         — Shared type definitions
    index.ts       — $lib barrel
  modules/
    <domain>/      — Domain modules
```

## `$lib` Organization

| Path                       | Purpose                                         | Import Example                                    |
| -------------------------- | ----------------------------------------------- | ------------------------------------------------- |
| `@quantm.io/ui/components` | Shared UI components (the library barrel)       | `import { Hello } from '@quantm.io/ui/components'` |
| `@quantm.io/ui`            | Library root, re-exports the components barrel  | `import { Hello } from '@quantm.io/ui'`            |
| `$lib/fns`                 | Pure utility functions                          | `import { format } from '$lib/fns'`                |
| `$lib/types`               | Shared type definitions                         | `import type { Payload } from '$lib/types'`        |
| `$modules/<domain>`        | Domain modules                                  | `import { ... } from '$modules/<domain>'`          |

UI components live in the shared library (`libs/ui`), never in the app. See [components.md](components.md) for the authoring conventions.

The root layout loads the library's theme: `import '@quantm.io/ui/styles';` — see [styling.md](styling.md) for the token and theme conventions.

## Static Assets

Static assets live in `static/` and are served without processing. Prefer importing assets via `$lib` or Vite's asset handling for cache-busting; reserve `static/` for files that must keep an exact path (e.g., `robots.txt`, `favicon.ico`).
