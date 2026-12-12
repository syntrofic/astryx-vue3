# @syntrofic/cli

This CLI ships with [Astryx Vue 3 on GitHub Releases](https://github.com/syntrofic/astryx-vue3/releases). It works offline with the components, composables, design tokens, and templates in the same release.

## Set up a Vue project

Use Node.js 22+ and Vue 3.5+. Download the release archive and its SHA-256 checksum, verify the archive, and extract it under `vendor/` in your application. Keep the CLI and its sibling directories together. From the project root run

```sh
node vendor/astryx-vue3/link.mjs
node vendor/astryx-vue3/cli/bin/syntrofic.mjs init
node vendor/astryx-vue3/cli/bin/syntrofic.mjs doctor
```

The link script makes the local `@syntrofic/*` imports and `syntrofic` command available through `node_modules`. Run it again if your package manager recreates that directory. All seven themes are included. Run `syntrofic docs theme` for CSS imports and the `Theme` wrapper.

The examples below use `syntrofic` for `node vendor/astryx-vue3/cli/bin/syntrofic.mjs`.

## Install or refresh project guidance

`init` adds a managed block to `AGENTS.md` and preserves your own instructions. It also refreshes existing Claude guidance files and adds the AGENTS.md import to an existing `GEMINI.md`. To store the guidance as a project skill, run `syntrofic init --to skills`. It writes the skill to `.agents/skills` and `.claude/skills`. A subsequent `init` uses the location of the installed guidance.

After updating the full release, run `syntrofic upgrade` to preview guidance changes or `syntrofic upgrade --apply` to update the files. `doctor` checks installed versions and project guidance, returns a non-zero exit status for missing or stale setup, and accepts `--json` for use in automation.

## Look up the Vue API

```sh
syntrofic search "confirmation dialog"
syntrofic component Button --detail full
syntrofic component --list --package core
syntrofic hook useTheme
syntrofic docs principles
syntrofic docs tokens
syntrofic template --list
syntrofic template login-card
```

Component results include import paths, props, events, and slots. Templates show the Vue reference entry from `apps/playground/src/templates`, including its imports for companion files or site context.

## Copy source for customization

```sh
syntrofic swizzle --list
syntrofic swizzle --list --package @syntrofic/lab
syntrofic swizzle CodeBlock --output ./src/local --plan
syntrofic swizzle CodeBlock --output ./src/local
```

The plan lists every file, existing conflict, and external dependency. The copy includes the Vue entry and its private dependencies. Keep the release linked for public imports and supply any third-party dependencies listed in the plan. Use a Vue SFC and TypeScript capable build tool. Only use `--overwrite` when you intend to replace the listed files, including any local edits.

For a page beside `src/local`, render the copied component with its required `code` prop.

```vue
<script setup lang="ts">
import {CodeBlock} from './local/CodeBlock';
</script>

<template>
  <CodeBlock code="const answer = 42;" language="ts" />
</template>
```
