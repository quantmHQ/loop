# File Naming Conventions

- **Single-word names**: Highly prioritized. `config`, `renderer`, `search`.
- **Multi-word names**: Last resort, must use `kebab-case`. `claim-naming`.
- **No `PascalCase` or `camelCase`**: All files are `lowercase` or `kebab-case`.

## Number

- **Singular** for one thing: `config.ts`, `renderer.ts`.
- **Plural** for a collection: `schemas.ts`, `addresses.ts`.

## Examples

- `config.ts` (one configuration loader)
- `schemas.ts` (a set of schemas)
- `claim-naming.ts` (kebab-case for a multi-word name)

## Dos and Don'ts

❌ **BAD**: `StatusBadge.ts` (PascalCase)
✅ **GOOD**: `status-badge.ts` (kebab-case)

❌ **BAD**: `claimNaming.ts` (camelCase)
✅ **GOOD**: `claim-naming.ts` (kebab-case)
