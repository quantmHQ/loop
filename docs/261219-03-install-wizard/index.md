# ADR-261219-03: Install Wizard

`loop --install` drops its arguments and becomes an interactive wizard: detected harnesses and machine-or-project scope are its only two questions, and it writes with zero confirm. The wizard installs harness plumbing and nothing else — paths default silently, conflicts skip toward `qtm setup`, non-TTY runs refuse with one sentence.

| Document                                                   | Summary                                                                                                                                                                                                          |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-install-wizard-design.md](01-install-wizard-design.md) | The wizard asks two questions — detected harnesses and machine-or-project scope — writes with zero confirm, drops `--project`, `--dry-run`, and `--force`, and hands conflicts and paths to `qtm setup`.         |
| [02-install-wizard-design-changelog.md](02-install-wizard-design-changelog.md) | What the wizard change shipped: the argument-less install surface, the Done panel report and its exit-code contract, the `@clack/prompts` cost with the 20.19 floor, and the four places implementation left the design. |
| [03-sync-dx-design.md](03-sync-dx-design.md)               | Draft — the sync contract as mechanism: dx surfaces and directions as data, a manifest for write provenance, a status command for drift. Unsettled; not recorded.                                                  |
