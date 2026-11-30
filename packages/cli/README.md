# @syntrofic/cli

Syntrofic UI's project setup and Vue documentation CLI. It ships a catalog of the Vue components, composables, design tokens, and page templates for its release.

## Install

```sh
pnpm add @syntrofic/core @syntrofic/theme-neutral
pnpm add -D @syntrofic/cli
pnpm exec syntrofic init
pnpm exec syntrofic doctor
```

Every `@syntrofic/*` package ships at the same version, so install matching versions of Core, the theme, and the CLI. The application needs Vue 3. If you're setting up the theme for the first time, run `pnpm exec syntrofic docs theme` for the stylesheet imports and the `Theme` wrapper.

## Install or refresh the project guidance

`init` adds a managed block to `AGENTS.md` and preserves your own instructions. It also refreshes existing Claude guidance files and adds the AGENTS.md import to an existing `GEMINI.md`. To store the guidance as a project skill, run `pnpm exec syntrofic init --to skills`. It writes the skill to `.agents/skills` and `.claude/skills`. A subsequent `init` uses the location of the installed guidance.

After upgrading Core and the CLI together, run `pnpm exec syntrofic upgrade` to preview any guidance changes or `pnpm exec syntrofic upgrade --apply` to update the files. `doctor` checks the installed versions and project guidance, returns a non-zero exit status for missing or stale setup, and accepts `--json` for use in automation.

## Look up the Vue API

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

Catalog commands work offline after installation. Component results include import paths, props, events, and slots. Templates show the Vue reference entry from `apps/playground/src/templates`, including its imports for any companion files or site context.
