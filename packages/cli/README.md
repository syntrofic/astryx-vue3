# @syntrofic/cli

Syntrofic UI's project setup and Vue documentation CLI. It ships a catalog of the Vue components, composables, design tokens, and page templates for its release.

## Install from GitHub source

The CLI is available as a local package tarball. npm publication is on hold. Use the same version of `@syntrofic/core` and `@syntrofic/cli`.

In a checkout of [syntrofic/syntrofic-ui](https://github.com/syntrofic/syntrofic-ui), use Node.js 22 or newer and pnpm 11. Build and pack Core, the Neutral theme, and the CLI:

```sh
pnpm install --frozen-lockfile
SYN_UI_PACK_DIR="$PWD/test-results/cli-pack"
SYN_UI_VERSION=$(node -p "require('./packages/cli/package.json').version")
mkdir -p "$SYN_UI_PACK_DIR"

pnpm --filter @syntrofic/core --filter @syntrofic/theme-neutral build
pnpm --filter @syntrofic/core pack --pack-destination "$SYN_UI_PACK_DIR"
pnpm --filter @syntrofic/theme-neutral pack --pack-destination "$SYN_UI_PACK_DIR"
pnpm --filter @syntrofic/cli pack --pack-destination "$SYN_UI_PACK_DIR"
```

If a macOS build reports a Rolldown code-signature error, follow the workspace Node setup in the [root README](../../README.md).

From the Vue app directory, use the paths from that shell to install the tarballs. An app with matching Core and a configured theme needs only the CLI tarball.

```sh
pnpm add "$SYN_UI_PACK_DIR/syntrofic-core-$SYN_UI_VERSION.tgz" \
  "$SYN_UI_PACK_DIR/syntrofic-theme-neutral-$SYN_UI_VERSION.tgz"
pnpm add -D "$SYN_UI_PACK_DIR/syntrofic-cli-$SYN_UI_VERSION.tgz"
pnpm exec syntrofic init
pnpm exec syntrofic doctor
```

The application needs Vue 3. If you're setting up the theme for the first time, run `pnpm exec syntrofic docs theme` for the stylesheet imports and the `Theme` wrapper.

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
