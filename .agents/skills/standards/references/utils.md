# Shared Utilities

Extract common functions into a shared package to guarantee consistency and reduce code duplication.

## Creating Utilities

1. **Isolation**: Create a dedicated folder for each utility (e.g., `src/my-util`).
2. **Documentation**: Include a self-contained `README.md` inside the folder explaining its purpose and usage.
3. **Purity**: Functions must be strictly typed and rely on zero side effects.
4. **Testing**: Always include unit tests.

## Using Utilities

Leverage existing utilities before reinventing them. Search the workspace for a helper that already does the job.
