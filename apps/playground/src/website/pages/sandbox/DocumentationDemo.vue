<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {DropdownMenu} from '@syntrofic/core/DropdownMenu';
import {List, ListItem} from '@syntrofic/core/List';
import {Table} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {componentCategories, getComponentDocs, getComponentName} from './documentationDemoData';
import {externalLinkIcon, maximizeIcon, sunIcon} from './documentationDemoIcons';
import DocumentationDemoPreview from './documentationDemoPreview.vue';

const activeNav = ref('button');
const selectedComponent = ref<string | null>(null);
const name = computed(() => getComponentName(activeNav.value));
const docs = computed(() => getComponentDocs(activeNav.value));
const anatomyColumns = [
  {key: 'element', header: 'Element'}, {key: 'required', header: 'Required'}, {key: 'description', header: 'Description'},
];
const previewMenuButton = {label: 'Variants', variant: 'ghost', size: 'sm'} as const;
const noop = () => {};
const previewMenuItems = ['Primary', 'Secondary', 'Ghost'].map(label => ({label, onClick: noop}));

function selectComponent(key: string) {
  selectedComponent.value = key;
  activeNav.value = key;
}
</script>

<template>
  <div class="documentation-demo">
    <aside class="documentation-demo__sidebar">
      <div class="documentation-demo__brand"><span>Astryx</span></div>
      <nav class="documentation-demo__nav" aria-label="Documentation">
        <List density="balanced">
          <ListItem label="Overview" :is-selected="selectedComponent === null" @click="selectedComponent = null" />
          <ListItem label="Getting started" @click="noop" />
          <ListItem label="Quick start" @click="noop" />
        </List>
        <div v-for="category in componentCategories" :key="category.label">
          <div class="documentation-demo__category-label">
            <Text type="supporting" weight="semibold" color="secondary">{{ category.label.toUpperCase() }}</Text>
          </div>
          <List density="balanced">
            <ListItem
              v-for="item in category.items" :key="item.key"
              :label="item.name" :is-selected="selectedComponent !== null && activeNav === item.key"
              @click="selectComponent(item.key)" />
          </List>
        </div>
      </nav>
    </aside>

    <main class="documentation-demo__main">
      <div v-if="selectedComponent === null" class="documentation-demo__overview">
        <div class="documentation-demo__hero">
          <div class="documentation-demo__hero-copy">
            <Text type="supporting" color="secondary">Astryx Design System</Text>
            <div class="documentation-demo__hero-title"><Text type="display-1">Web overview</Text></div>
            <div class="documentation-demo__hero-intro">
              <Text type="large" color="secondary">
                Astryx Web React is an open-source UI library created by the Astryx Design Team to help developers quickly build beautiful, accessible products.
              </Text>
            </div>
            <div class="documentation-demo__hero-action">
              <Button label="Get started" variant="primary" size="lg" @click="selectComponent('button')" />
            </div>
          </div>
          <div class="documentation-demo__hero-space" aria-hidden="true"></div>
        </div>
        <section v-for="category in componentCategories" :key="category.label" class="documentation-demo__category">
          <div class="documentation-demo__category-title"><Text type="display-2">{{ category.label }}</Text></div>
          <div class="documentation-demo__cards">
            <article v-for="item in category.items" :key="item.key" class="documentation-demo__entry">
              <Card variant="muted" :padding="0" :min-height="160" :xstyle="{borderRadius: '12px'}" />
              <div class="documentation-demo__entry-copy">
                <Text type="body" :style="{fontWeight: 700}">{{ item.name }}</Text>
                <Text type="body" color="secondary">{{ item.desc }}</Text>
              </div>
              <button type="button" class="documentation-demo__entry-action" :aria-label="item.name" @click="selectComponent(item.key)"></button>
            </article>
          </div>
        </section>
      </div>

      <div v-else class="documentation-demo__detail">
        <div class="documentation-demo__name"><Text type="display-1">{{ name }}</Text></div>
        <div class="documentation-demo__updated">
          <Text type="supporting" color="secondary">March 30, 2026 · Updated 5:40 p.m. PST</Text>
        </div>
        <div class="documentation-demo__preview">
          <div class="documentation-demo__preview-toolbar">
            <Text type="supporting" weight="semibold" color="secondary">Live preview</Text>
            <div class="documentation-demo__preview-actions">
              <Button label="Open in Craft" variant="ghost" size="sm" :icon="externalLinkIcon()" />
              <DropdownMenu :button="previewMenuButton" :has-chevron="false" :items="previewMenuItems" />
              <Button label="Toggle theme" variant="ghost" size="sm" is-icon-only :icon="sunIcon()" />
              <Button label="Fullscreen" variant="ghost" size="sm" is-icon-only :icon="maximizeIcon()" />
            </div>
          </div>
          <div class="documentation-demo__preview-body">
            <DocumentationDemoPreview :key="activeNav" :component-key="activeNav" />
          </div>
        </div>
        <section class="documentation-demo__description">
          <Heading :level="3">{{ docs.tagline }}</Heading>
          <div class="documentation-demo__description-copy"><Text type="body">{{ docs.description }}</Text></div>
          <div class="documentation-demo__usage">
            <Heading :level="4">When to use</Heading>
            <List density="compact" list-style="disc">
              <ListItem v-for="item in docs.whenToUse" :key="item" :label="item" />
            </List>
          </div>
          <div class="documentation-demo__usage">
            <Heading :level="4">When NOT to use</Heading>
            <List density="compact" list-style="disc">
              <ListItem v-for="item in docs.whenNotToUse" :key="item" :label="item" />
            </List>
          </div>
        </section>
        <section class="documentation-demo__anatomy">
          <Heading :level="2">Anatomy</Heading>
          <div class="documentation-demo__anatomy-diagram">
            <Text type="supporting" color="secondary">Anatomy diagram</Text>
          </div>
          <div class="documentation-demo__anatomy-copy">
            <Text type="body">
              The {{ name }} is composed of the following elements. Required elements must always be present, while optional elements can be included as needed.
            </Text>
          </div>
          <div class="documentation-demo__anatomy-table">
            <Table :data="docs.anatomy" :columns="anatomyColumns" />
          </div>
        </section>
      </div>
    </main>
  </div>
</template>

<style scoped>
.documentation-demo {
  display: flex;
  height: 100vh;
  background-color: var(--color-background-surface, #ffffff);
  font-family: system-ui, -apple-system, sans-serif;
}
.documentation-demo__sidebar {
  width: 240px;
  min-width: 240px;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: var(--color-background-surface, #ffffff);
  overflow: hidden;
}
.documentation-demo__brand {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  padding: 16px 24px 8px;
  font-weight: 700;
  font-size: 18px;
}
.documentation-demo__nav { flex: 1; overflow-y: auto; padding: 0 16px 16px; }
.documentation-demo__category-label {
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 12px 8px 4px;
  margin: 0;
}
.documentation-demo__main { flex: 1; overflow-y: auto; padding: 32px 40px; }
.documentation-demo__overview { max-width: 1200px; margin: 0 auto; }
.documentation-demo__hero {
  margin-bottom: 48px;
  background-color: var(--color-background-accent-muted, #e3f2fd);
  border-radius: 24px;
  padding: 60px;
  display: flex;
  align-items: center;
  gap: 48px;
  overflow: hidden;
  min-height: 320px;
}
.documentation-demo__hero-copy { flex: 1; min-width: 0; }
.documentation-demo__hero-space { flex: 1; }
.documentation-demo__hero-title { margin-top: 8px; }
.documentation-demo__hero-intro { margin-top: 16px; }
.documentation-demo__hero-action { margin-top: 24px; }
.documentation-demo__category { margin-bottom: 64px; }
.documentation-demo__category-title { margin-bottom: 16px; }
.documentation-demo__cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 32px; }
.documentation-demo__entry { position: relative; }
.documentation-demo__entry-copy { padding-top: 12px; }
.documentation-demo__entry-action {
  position: absolute;
  inset: 0;
  width: 100%;
  border: 0;
  border-radius: 12px;
  padding: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.documentation-demo__entry-action:focus-visible {
  outline: var(--focus-outline-width) var(--focus-outline-style) var(--focus-outline-color);
  outline-offset: 2px;
}
.documentation-demo__detail { max-width: 840px; margin: 0 auto; }
.documentation-demo__name { margin-bottom: 8px; }
.documentation-demo__updated { margin-bottom: 32px; }
.documentation-demo__preview {
  border: 1px solid var(--color-divider, rgba(0, 0, 0, 0.1));
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 48px;
}
.documentation-demo__preview-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-bottom: 1px solid var(--color-divider, rgba(0, 0, 0, 0.08));
  background-color: var(--color-background-surface, #ffffff);
}
.documentation-demo__preview-actions { display: flex; align-items: center; gap: 4px; }
.documentation-demo__preview-body {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 280px;
  background-color: var(--color-background-muted, #f5f5f5);
}
.documentation-demo__description, .documentation-demo__anatomy { margin-bottom: 48px; }
.documentation-demo__description-copy { margin-top: 12px; }
.documentation-demo__usage { margin-top: 24px; }
.documentation-demo__usage :deep(.astryx-list) { margin-top: 8px; }
.documentation-demo__anatomy-diagram {
  margin-top: 16px;
  height: 320px;
  background-color: var(--color-background-muted, #f5f5f5);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.documentation-demo__anatomy-copy, .documentation-demo__anatomy-table { margin-top: 16px; }
</style>
