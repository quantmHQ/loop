# ADR-20261217-05: Saner Configs

The authored config file leaves the generated `.agents/` directory. Project config lands `quantm.toml` at the discovered project root; user config lands `~/.config/quantm/config.toml`. Discovery marker, merge order, keys, and error policy stand. The config file also carries the install marker: the `[install]` section records the installer action — the version that last acted — and the setup skill reads it as the baseline that keeps user overrides alive across workflow updates.

Stages: discovery — `01-saner-configs-discovery.md`, `03-install-version-discovery.md`; design — `02-saner-configs-design.md`, `04-install-version-design.md`; changelogs — `05-install-version-design-changelog.md`; retrospective — `06-install-version-retrospective.md`.

| Document | Summary |
| --- | --- |
| [01-saner-configs-discovery.md](01-saner-configs-discovery.md) | Discovery: the config file is authored state inside the never-hand-edit directory — invisible at adoption and debugging, borne by every future adopter, latent here. |
| [02-saner-configs-design.md](02-saner-configs-design.md) | Design: project config to `<root>/quantm.toml`, user config to `~/.config/quantm/config.toml`; marker, merge, keys, error policy unchanged; no fallback reads. |
| [03-install-version-discovery.md](03-install-version-discovery.md) | Discovery: the install action leaves no trace — no marker names what installed or at which version, so one user edit freezes the whole workflow tree and the setup skill starts blind. |
| [04-install-version-design.md](04-install-version-design.md) | Design: the `[install]` marker records the installer version at action time; that version is the baseline a workflow update reads three ways, pulling installer content forward and keeping user overrides. |
| [05-install-version-design-changelog.md](05-install-version-design-changelog.md) | Changelog: both designs already implemented and committed; the flight verified them and moved the README's Configuration section off the retired `.agents/quantm/` config paths. |
| [06-install-version-retrospective.md](06-install-version-retrospective.md) | Retrospective: the three-way read side overreached the design — `tree.ts` and the `plan.ts` resolver are maintenance debt, cut; the `[install]` marker and the config relocation hold as the starting direction. |
| [07-install-version-retrospective-changelog.md](07-install-version-retrospective-changelog.md) | Changelog: the disposition lands — `tree.ts` deleted, the resolver reverted to plain copying, resolver specs cut with their code; the stamp, the relocation, and `stamped`/`marked` hold. |
