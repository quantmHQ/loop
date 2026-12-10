---
name: standards
description: >
  Coding conventions, file naming rules, and shared utility rules for the Quantm
  monorepo. Use when creating new files or adding shared helpers.
---

# Monorepo Coding Standards

## Critical Rules

These rules apply everywhere. Violations will be rejected in review.

1. **No `camelCase`**: Variables, functions, and methods must be one word, entirely lowercase. Zero camelCase for internal code. (`req`, `ctx`, `err`, `db`, `tx`).
2. **No `PascalCase` filenames**: All files are `lowercase` or `kebab-case`.
3. **No comments**: Do not add comments unless explicitly asked.
4. **Third-party exemption**: When external libraries require `camelCase` payloads or APIs, use them as-is. Do not fight the library.

## Reference Index

Load these references when working on the corresponding task:

- Read [references/file-naming.md](references/file-naming.md) when creating new files or unsure about naming.
- Read [references/utils.md](references/utils.md) when adding shared helpers.

## Complementary Skills

Skills that must be loaded in tandem:

- `typescript` — TypeScript coding conventions (brevity, naming, type patterns)
