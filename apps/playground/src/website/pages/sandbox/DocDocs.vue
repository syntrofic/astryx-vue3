<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox v0.7.17 doc-docs (MIT).
import {ref} from 'vue';
import {Badge, Button, DropdownMenu, Heading, Text} from '@syntrofic/core';
import DocDocsNavItem from './docDocsNavItem.vue';
import {docDocsIcon} from './docDocsIcons';
import {BUTTON_CODE_LINES} from './docDocsCode';

const activeNav = ref('button');
const inputsExpanded = ref(true);
const showCode = ref(true);
const activeRightNav = ref('usage');
const gettingStarted = [['getting-started', 'Getting started'], ['quick-start', 'Quick start']] as const;
const components = [['button', 'Button'], ['stepper', 'Stepper']] as const;
const inputGroups = [
  {label: 'Text & Number', entries: [['text-input', 'Text input'], ['number-input', 'Number input'], ['text-area', 'Text area']]},
  {label: 'Date', entries: [['date-picker', 'Date picker'], ['date-input', 'Date input'], ['time-range-picker', 'Time range picker']]},
] as const;
const right = [['usage', 'Usage'], ['code', 'Code'], ['tokens', 'Tokens'], ['accessibility', 'Accessibility']] as const;
// The upstream composition lists alternate settings without changing the sample.
const menuItems = (labels: readonly string[]) => labels.map(label => ({label, onClick: () => {}}));
const variants = menuItems(['Primary', 'Secondary', 'Ghost']);
const modes = menuItems(['Light', 'Dark']);
</script>

<template>
  <div class="doc-docs">
    <aside class="doc-docs__left">
      <header class="doc-docs__left-header">
        <div class="doc-docs__branding">
          <Button label="Menu" variant="ghost" size="sm" :icon="docDocsIcon('hamburger')" />
          <span class="doc-docs__wordmark">Astryx</span>
          <span class="doc-docs__brand-divider" aria-hidden="true" />
          <span class="doc-docs__docs">Docs</span>
        </div>
        <Button label="Collapse sidebar" variant="ghost" size="sm" :icon="docDocsIcon('sidebarCollapse')" />
      </header>
      <nav class="doc-docs__nav" aria-label="Documentation">
        <DocDocsNavItem v-for="[id, label] in gettingStarted" :key="id" :label="label" :active="activeNav === id" @click="activeNav = id" />
        <div class="doc-docs__section-label">Components</div>
        <DocDocsNavItem v-for="[id, label] in components" :key="id" :label="label" :active="activeNav === id" @click="activeNav = id" />
        <DocDocsNavItem label="Inputs" expandable :expanded="inputsExpanded" @click="inputsExpanded = !inputsExpanded" />
        <template v-if="inputsExpanded">
          <template v-for="group in inputGroups" :key="group.label">
            <div class="doc-docs__section-label doc-docs__section-label--nested">{{ group.label }}</div>
            <DocDocsNavItem v-for="[id, label] in group.entries" :key="id" :label="label" :indent="1" :active="activeNav === id" @click="activeNav = id" />
          </template>
        </template>
      </nav>
    </aside>

    <main class="doc-docs__main">
      <article class="doc-docs__article">
        <h1>Button</h1>
        <p class="doc-docs__date">March 30, 2026 · Updated 5:40 p.m. PST</p>
        <section class="doc-docs__live" aria-label="Live preview">
          <header class="doc-docs__live-header">
            <span>Live preview</span>
            <div class="doc-docs__toolbar">
              <Button label="Open in Craft" variant="ghost" size="sm" :icon="docDocsIcon('externalLink')" />
              <DropdownMenu :button="{label: 'Variant', variant: 'ghost', size: 'sm'}" has-chevron :items="variants" />
              <DropdownMenu :button="{label: 'Light', variant: 'ghost', size: 'sm'}" has-chevron :items="modes" />
              <Button label="Toggle code" :variant="showCode ? 'secondary' : 'ghost'" size="sm"
                :icon="docDocsIcon('code')" :aria-pressed="showCode" :on-click="() => showCode = !showCode" />
              <Button label="Fullscreen" variant="ghost" size="sm" :icon="docDocsIcon('fullscreen')" />
            </div>
          </header>
          <div class="doc-docs__split">
            <div class="doc-docs__example">
              <Button label="Button" variant="primary" :icon="docDocsIcon('plus')">
                <template #end-content><Badge label="New" variant="info" /></template>
              </Button>
            </div>
            <div v-if="showCode" class="doc-docs__code">
              <pre aria-label="Button example source"><code><span v-for="(line, index) in BUTTON_CODE_LINES" :key="index" class="doc-docs__code-line"><span class="doc-docs__line-number" aria-hidden="true">{{ index + 1 }}</span><span><span v-for="(span, spanIndex) in line.spans" :key="spanIndex" :style="{color: span.color}">{{ span.text }}</span></span></span></code></pre>
            </div>
          </div>
        </section>

        <div class="doc-docs__lead"><Heading :level="2">A button initiates an instantaneous action.</Heading></div>
        <div class="doc-docs__lead"><Text type="body">Buttons are clickable elements used to trigger actions. They communicate calls to action to the user and allow users to interact with pages in a variety of ways. Button labels express what action will occur when the user interacts with it. Buttons can contain a combination of a clear label and an icon, while standalone icon buttons are reserved for recurring, universally understood actions.</Text></div>
        <div class="doc-docs__when"><Heading :level="3">When to use</Heading></div>
        <ul class="doc-docs__uses">
          <li>Triggering form submissions or confirming a dialog</li>
          <li>Navigating to a new page or view within the application</li>
          <li>Starting a new process or workflow (e.g., &quot;Create new&quot;)</li>
          <li>Toggling a UI element or performing an inline action</li>
          <li>Performing destructive actions such as deleting items; use the danger variant for these</li>
        </ul>
      </article>
    </main>

    <aside class="doc-docs__right">
      <nav aria-label="On this page">
        <div class="doc-docs__toc-title">On this page</div>
        <button v-for="[id, label] in right" :key="id" type="button" class="doc-docs__toc-entry"
          :aria-current="activeRightNav === id ? 'location' : undefined" @click="activeRightNav = id">{{ label }}</button>
      </nav>
    </aside>
  </div>
</template>

<style scoped>
.doc-docs { display: flex; height: 100vh; overflow-x: auto; color: var(--color-text-primary); background: var(--color-background-surface, #fff); font-family: system-ui, -apple-system, sans-serif; }
.doc-docs__left { flex: 0 0 240px; height: 100%; border-inline-end: 1px solid var(--color-divider, var(--color-border)); display: flex; flex-direction: column; background: var(--color-background-surface, #fff); overflow: hidden; }
.doc-docs__left-header, .doc-docs__live-header { display: flex; align-items: center; justify-content: space-between; }
.doc-docs__left-header { padding: 10px 8px; flex-shrink: 0; }
.doc-docs__branding { display: flex; align-items: center; gap: 6px; }
.doc-docs__wordmark { font-size: 20px; font-weight: 800; letter-spacing: -.03em; }
.doc-docs__brand-divider { width: 1px; height: 20px; background: var(--color-divider, var(--color-border)); flex-shrink: 0; }
.doc-docs__docs { font-size: 16px; font-weight: 600; }
.doc-docs__nav { flex: 1; overflow-y: auto; padding-block-end: 16px; }
.doc-docs__section-label { margin-inline: 8px; padding: 12px 12px 4px; font-size: 11px; font-weight: 600; color: var(--color-text-secondary); text-transform: uppercase; letter-spacing: .05em; }
.doc-docs__section-label--nested { padding-inline-start: 28px; }
.doc-docs__main { flex: 1; min-width: 460px; overflow-y: auto; padding: 32px 40px; }
.doc-docs__article { max-width: 840px; }
.doc-docs__article h1 { margin: 0; font-size: 48px; font-weight: 700; letter-spacing: -.02em; line-height: 1.1; }
.doc-docs__date { margin: 8px 0 32px; font-size: 14px; color: var(--color-text-secondary); }
.doc-docs__live { border: 1px solid var(--color-divider, var(--color-border)); border-radius: 12px; overflow: hidden; margin-block-end: 40px; }
.doc-docs__live-header { gap: 6px; padding: 8px 12px; border-block-end: 1px solid var(--color-divider, var(--color-border)); background: var(--color-background-surface); color: var(--color-text-secondary); font-size: 13px; font-weight: 600; }
.doc-docs__toolbar { display: flex; align-items: center; justify-content: end; gap: 4px; flex-wrap: wrap; }
.doc-docs__split { display: flex; min-height: 280px; }
.doc-docs__example { flex: 1; display: grid; place-items: center; background: var(--color-background-body); padding: 32px; }
.doc-docs__code { width: 360px; background: #282c34; padding-block: 20px; overflow-x: auto; border-inline-start: 1px solid var(--color-divider, var(--color-border)); }
.doc-docs__code pre { margin: 0; font-family: "SF Mono", "Roboto Mono", "Fira Code", monospace; font-size: 13px; line-height: 22px; }
.doc-docs__code code { font: inherit; }
.doc-docs__code-line { display: flex; min-height: 22px; padding-inline: 20px; white-space: pre; }
.doc-docs__line-number { width: 32px; text-align: end; color: #636d83; margin-inline-end: 16px; user-select: none; flex-shrink: 0; }
.doc-docs__lead { margin-block-end: 32px; }
.doc-docs__when { margin-block-end: 16px; }
.doc-docs__uses { margin: 0; padding-inline-start: 20px; font-size: 15px; line-height: 1.7; }
.doc-docs__right { flex: 0 0 200px; padding: 32px 20px; position: sticky; inset-block-start: 0; height: 100%; box-sizing: border-box; }
.doc-docs__toc-title { font-size: 11px; font-weight: 700; color: var(--color-text-secondary); text-transform: uppercase; letter-spacing: .08em; margin-block-end: 12px; }
.doc-docs__toc-entry { display: block; text-align: start; width: 100%; padding: 6px 0 6px 12px; border: 0; border-inline-start: 2px solid transparent; background: transparent; cursor: pointer; color: var(--color-text-secondary); font: inherit; font-size: 13px; transition: color 150ms ease; }
.doc-docs__toc-entry[aria-current] { color: var(--color-text-accent, #0066ff); font-weight: 600; border-inline-start-color: var(--color-accent, #0066ff); }
</style>
