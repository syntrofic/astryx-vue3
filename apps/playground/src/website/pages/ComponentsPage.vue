<script setup lang="ts">
import {computed} from 'vue';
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
import ComponentSidebar from '../components/component-detail/ComponentSidebar.vue';
import ComponentDetailPage from './ComponentDetailPage.vue';
import {GALLERY_CATEGORIES, findComponentEntry, galleryItems, type GalleryItem} from '../data/componentLibrary';
import NotFoundPage from './NotFoundPage.vue';

const props = defineProps<{docSlug?: string}>();
const isDetail = computed(() => Boolean(props.docSlug));
const isMissingDetail = computed(() => isDetail.value && !findComponentEntry(props.docSlug));
const items = galleryItems();
const readyItems = computed(() => items.filter(item => item.isReady));
const canaryItems = computed(() => items.filter(item => !item.isReady));
const categories = computed(() => GALLERY_CATEGORIES.map(category => ({
  category,
  items: readyItems.value.filter(item => item.category === category).sort((a, b) => a.displayName.localeCompare(b.displayName)),
})).filter(group => group.items.length > 0));
const canaryCategories = computed(() => {
  const grouped = new Map<string, GalleryItem[]>();
  for (const item of canaryItems.value) grouped.set(item.packageName, [...(grouped.get(item.packageName) ?? []), item]);
  return [...grouped.entries()].map(([packageName, rows]) => ({
    packageName,
    label: packageName.replace('@astryxdesign/', '').replace(/^./, char => char.toUpperCase()),
    items: rows.sort((a, b) => a.displayName.localeCompare(b.displayName)),
  }));
});
</script>

<template>
  <NotFoundPage v-if="isMissingDetail" />
  <ComponentDetailPage v-else-if="isDetail" :doc-slug="docSlug" />
  <div v-else class="components-shell">
    <ComponentSidebar />
    <div class="components-main">
      <VStack :gap="4" h-align="center" class="components-hero">
        <Heading :level="1" type="display-1">Browse the library</Heading>
        <Text type="large" color="secondary" class="components-subtitle">
          Every component, with copy-ready examples for every variant, state, and pattern.
        </Text>
        <HStack :gap="3" wrap="wrap" h-align="center">
          <Popover label="Install core library" :padding="3" :width="360">
            <Button variant="primary" size="lg" label="Install core library" />
            <template #content>
              <VStack :gap="3">
                <VStack :gap="1">
                  <Text type="supporting" weight="semibold">1. Install the package</Text>
                  <Card variant="default" :padding="0"><CodeExampleBlock code="npm install @astryxdesign/core" language="bash" has-copy-button /></Card>
                </VStack>
                <VStack :gap="1">
                  <Text type="supporting" weight="semibold">2. Import a component</Text>
                  <Card variant="default" :padding="0"><CodeExampleBlock code="import {Button} from '@astryxdesign/core/Button';" language="typescript" has-copy-button /></Card>
                </VStack>
              </VStack>
            </template>
          </Popover>
          <Button variant="secondary" size="lg" label="View Figma" href="https://www.figma.com/community/file/1659998707120781098/astryx-library-community" target="_blank" />
        </HStack>
      </VStack>

      <VStack :gap="8" class="components-sections">
        <VStack v-for="group in categories" :key="group.category" :gap="4">
          <Divider />
          <Heading :level="2">{{ group.category }}</Heading>
          <Grid :columns="{minWidth: 300}" :gap="3" :row-gap="4" class="components-grid">
            <ClickableCard v-for="item in group.items" :key="item.name" variant="transparent" :padding="0" :href="item.href" class="component-tile">
              <VStack :gap="2">
                <div class="component-thumb"><ComponentPreview :name="item.name" /></div>
                <Text type="body" weight="medium">{{ item.displayName }}<template v-if="item.isDeprecated"> (Deprecated)</template></Text>
                <Text type="supporting" color="secondary" :max-lines="3">{{ item.description }}</Text>
              </VStack>
            </ClickableCard>
          </Grid>
        </VStack>
        <VStack v-for="group in canaryCategories" :key="group.packageName" :gap="4">
          <Divider />
          <Heading :level="2">{{ group.label }} <Text type="supporting" color="secondary">Canary</Text></Heading>
          <Grid :columns="{minWidth: 300}" :gap="3" :row-gap="4" class="components-grid">
            <ClickableCard v-for="item in group.items" :key="item.name" variant="transparent" :padding="0" :href="item.href" class="component-tile">
              <VStack :gap="2">
                <div class="component-thumb component-thumb--empty" />
                <Text type="body" weight="medium">{{ item.displayName }}<template v-if="item.isDeprecated"> (Deprecated)</template></Text>
                <Text type="supporting" color="secondary" :max-lines="3">{{ item.description }}</Text>
              </VStack>
            </ClickableCard>
          </Grid>
        </VStack>
      </VStack>
    </div>
  </div>
</template>

<style scoped>
.components-shell {
  display: flex;
  gap: var(--spacing-8);
  width: min(1240px, 100%);
  margin-inline: auto;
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
.components-grid { width: 100%; }
.component-tile { height: 100%; }
.component-thumb {
  aspect-ratio: 16 / 10;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border: 1px solid var(--color-border-subtle);
  border-radius: var(--radius-container);
  background: var(--color-background-muted);
  padding: var(--spacing-4);
}
.component-thumb--empty { background: var(--color-background-muted); }
@media (max-width: 900px) {
  .components-shell { flex-direction: column; padding: var(--spacing-4); }
}
</style>
