<script setup lang="ts">
import {computed} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {Divider} from '@syntrofic/core/Divider';
import {Grid} from '@syntrofic/core/Grid';
import {Popover} from '@syntrofic/core/Popover';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import ComponentPreview from '../ComponentPreview.vue';
import CodeExampleBlock from '../components/component-detail/CodeExampleBlock.vue';
import ComponentDetailPage from './ComponentDetailPage.vue';
import {GALLERY_CATEGORIES, componentPackages, findComponentEntry, galleryItems, type GalleryItem} from '../data/componentLibrary';
import NotFoundPage from './NotFoundPage.vue';
import {FlaskConical} from '../components/docs/lucideIcons';

const props = defineProps<{docSlug?: string}>();
const isDetail = computed(() => Boolean(props.docSlug));
const isMissingDetail = computed(() => isDetail.value && !findComponentEntry(props.docSlug));
const items = galleryItems();

interface GalleryGroup {
  key: string;
  label: string;
  canary: boolean;
  items: GalleryItem[];
}

const packageDisplayName = new Map(componentPackages.map(pkg => [pkg.name, pkg.displayName]));

const readyGroups = computed<GalleryGroup[]>(() =>
  GALLERY_CATEGORIES.map(category => ({
    key: `ready-${category}`,
    label: category,
    canary: false,
    // Upstream keeps registry order inside a category; it does not re-sort it.
    items: items.filter(item => item.isReady && item.category === category),
  })).filter(group => group.items.length > 0),
);

const canaryGroups = computed<GalleryGroup[]>(() => {
  const grouped = new Map<string, GalleryItem[]>();
  for (const item of items.filter(row => !row.isReady)) {
    grouped.set(item.packageName, [...(grouped.get(item.packageName) ?? []), item]);
  }
  return [...grouped.entries()].map(([packageName, rows]) => ({
    key: `canary-${packageName}`,
    label: packageDisplayName.get(packageName) ?? packageName.replace('@astryxdesign/', '').replace(/^./, char => char.toUpperCase()),
    canary: true,
    items: rows.sort((a, b) => a.displayName.localeCompare(b.displayName)),
  }));
});

// Production astryx.atmeta.com lists ready components only; canary packages
// (lab, charts, vega) appear on the canary docs build.
const SHOW_CANARY = false;
const groups = computed(() => (SHOW_CANARY ? [...readyGroups.value, ...canaryGroups.value] : readyGroups.value));
</script>

<template>
  <NotFoundPage v-if="isMissingDetail" />
  <ComponentDetailPage v-else-if="isDetail" :doc-slug="docSlug" />
  <div v-else class="components-shell">
    <div class="components-main">
      <VStack :gap="4" h-align="center" class="components-hero">
        <!-- Upstream uses display Text here, not a heading element. -->
        <Text type="display-1" class="components-title">Browse the library</Text>
        <Text type="large" color="secondary" class="components-subtitle">
          Every component, with copy-ready examples for every variant, state, and pattern.
        </Text>
        <HStack :gap="3" wrap="wrap" h-align="center">
          <Popover label="Install core library" :padding="3" :width="360">
            <Button variant="primary" size="lg" label="Install core library" />
            <template #content>
              <VStack :gap="3">
                <Button label="Download GitHub release" href="https://github.com/syntrofic/astryx-vue3/releases/latest" target="_blank" />
                <VStack :gap="1">
                  <Text type="supporting" weight="semibold">1. Extract the GitHub release into vendor/</Text>
                  <Card variant="default" :padding="0"><CodeExampleBlock code="node vendor/astryx-vue3/link.mjs" language="bash" has-copy-button /></Card>
                </VStack>
                <VStack :gap="1">
                  <Text type="supporting" weight="semibold">2. Import a component</Text>
                  <Card variant="default" :padding="0"><CodeExampleBlock code="import {Button} from '@syntrofic/core/Button';" language="typescript" has-copy-button /></Card>
                </VStack>
              </VStack>
            </template>
          </Popover>
          <Button variant="secondary" size="lg" label="View Figma" href="https://www.figma.com/community/file/1659998707120781098/astryx-library-community" target="_blank" />
        </HStack>
      </VStack>

      <VStack :gap="8" class="components-sections">
        <VStack v-for="group in groups" :key="group.key" :gap="4">
          <Divider />
          <div class="components-category-heading">
            <Heading :level="2">{{ group.label }}</Heading>
            <span v-if="group.canary" class="components-canary-icon" role="img" aria-label="Canary">
              <component :is="FlaskConical" aria-hidden="true" />
            </span>
          </div>
          <Grid :columns="{minWidth: 300}" :gap="3" :row-gap="4" class="components-grid">
            <div v-for="item in group.items" :key="item.name" class="component-tile-wrap">
              <ClickableCard variant="transparent" :padding="0" :href="item.href" class="component-tile">
                <div class="component-thumb"><ComponentPreview :name="item.name" /></div>
              </ClickableCard>
              <div class="component-tile-label">
                <Text type="supporting">{{ item.displayName }}</Text>
                <Badge v-if="item.isDeprecated" variant="neutral" label="Deprecated" />
              </div>
            </div>
          </Grid>
        </VStack>
      </VStack>
    </div>
  </div>
</template>

<style scoped>
.components-shell {
  display: block;
  padding: var(--spacing-6);
}
.components-main { flex: 1; min-width: 0; }
.components-hero {
  align-items: center;
  text-align: center;
  padding-block: 0 var(--spacing-10);
}
.components-subtitle { max-width: 680px; }
.components-sections { width: 100%; }
.components-category-heading {
  display: flex;
  align-items: baseline;
  gap: var(--spacing-2);
}
.components-canary-icon {
  display: inline-flex;
  width: 1em;
  height: 1em;
  color: var(--color-text-secondary);
}
.components-canary-icon svg {
  width: 1em;
  height: 1em;
}
.components-grid { width: 100%; }
.component-tile-wrap {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
  min-width: 0;
}
.component-tile {
  display: block;
  width: 100%;
}
.component-thumb {
  position: relative;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border: 1px solid var(--color-border-subtle);
  border-radius: var(--radius-container);
  background: var(--color-background-muted);
}
.component-tile-label {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  min-height: 20px;
}
@media (max-width: 900px) {
  .components-shell { flex-direction: column; padding: var(--spacing-4); }
}
</style>
