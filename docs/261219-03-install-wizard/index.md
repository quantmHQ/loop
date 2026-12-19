# ADR-261219-03: Install Wizard

`loop --install` drops its arguments and becomes an interactive wizard: detected harnesses and machine-or-project scope are its only two questions, and it writes with zero confirm. The wizard installs harness plumbing and nothing else — paths default silently, conflicts skip toward `qtm setup`, non-TTY runs refuse with one sentence.

| Document                                                   | Summary                                                                                                                                                                                                          |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-install-wizard-design.md](01-install-wizard-design.md) | The wizard asks two questions — detected harnesses and machine-or-project scope — writes with zero confirm, drops `--project`, `--dry-run`, and `--force`, and hands conflicts and paths to `qtm setup`.         |
