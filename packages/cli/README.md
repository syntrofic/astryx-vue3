# @syntrofic/cli

Install this CLI as a development dependency of a Vue application using Syntrofic UI. The CLI carries the Vue catalog for its release and checks it against the versions installed in the application.

## Install the project guidance

Use the same release of `@syntrofic/core` and `@syntrofic/cli`. If your registry does not have the packages, build and pack them in the Syntrofic workspace and install the tarballs into the application.

```sh
pnpm add -D @syntrofic/cli
pnpm exec syntrofic init
pnpm exec syntrofic doctor
```

`init` adds a managed block to `AGENTS.md`. It also refreshes existing Claude guidance files and adds the AGENTS.md import to an existing `GEMINI.md`. Your own instructions stay in the file. To store the guidance as a project skill, run `pnpm exec syntrofic init --to skills`. It writes the skill to `.agents/skills` and `.claude/skills`. A subsequent `init` remembers the installed location.

After upgrading your dependencies, run `pnpm exec syntrofic upgrade` to preview guidance changes or `pnpm exec syntrofic upgrade --apply` to update the files. `doctor` reads the project, returns a non-zero exit status for missing or stale setup, and accepts `--json` for use in CI.

## Use the installed design system

```sh
pnpm exec syntrofic search "confirmation dialog"
pnpm exec syntrofic component Button --detail full
pnpm exec syntrofic component --list --package core
pnpm exec syntrofic hook useTheme
pnpm exec syntrofic docs principles
pnpm exec syntrofic docs tokens
pnpm exec syntrofic template --list
pnpm exec syntrofic template login-card
```

Templates show the Vue reference entry. Entries that use companion files or site context include the same imports as the source in `apps/playground/src/templates`. Catalog commands work offline.

From a Syntrofic UI checkout, run `pnpm --filter @syntrofic/cli pack` to build a CLI tarball. Install it with `pnpm add -D /path/to/syntrofic-cli-<version>.tgz`, then follow the setup above.
