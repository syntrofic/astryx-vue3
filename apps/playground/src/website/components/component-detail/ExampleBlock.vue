<script setup lang="ts">
import {computed, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Section} from '@syntrofic/core/Section';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Text} from '@syntrofic/core/Text';
import {
  shadcnInstallCommand,
  SHADCN_REGISTRY_IS_PREVIEW,
  type PrerenderedExample,
} from '../../data/componentLibrary';
import CodeExampleBlock from './CodeExampleBlock.vue';
import ComponentPreviewTheme from './ComponentPreviewTheme.vue';
import ExampleAnchor from './ExampleAnchor.vue';
import MarkdownText from './MarkdownText.vue';

/**
 * One authored upstream example: a deep-linkable card with the example name,
 * its prerendered live preview, and Description/Code/Install tabs. Mirrors
 * upstream `component-detail/ExampleBlock.tsx`. The preview HTML is the
 * upstream React block's server-rendered initial output (see
 * scripts/generate-example-previews.mjs); it is static, not interactive.
 */
const props = defineProps<{
  entry: PrerenderedExample;
  componentName: string;
}>();

const tab = ref<'description' | 'code' | 'install'>('description');

// Upstream buildPlaygroundHref compresses the source into the playground URL;
// the replication links the playground root.
const playgroundHref = '#/playground';
const installCommand = computed(() =>
  props.entry.registryItemPath ? shadcnInstallCommand(props.entry.registryItemPath) : '',
);
const panelPadding = computed(() => (tab.value === 'code' ? 0 : 4));
</script>

<template>
  <ExampleAnchor :id="entry.anchorId">
    <ComponentPreviewTheme>
      <Card :padding="3" class="cd-example-card">
        <!-- This stack's gap separates the title from the example, and the
             tabs' divider separates the example from the tabs; nothing pads
             the example itself. -->
        <VStack :gap="3">
          <Text type="body" weight="medium">{{ entry.name }}</Text>
          <div class="cd-example-live">
            <div class="cd-example-root" v-html="entry.html ?? ''" />
          </div>
        </VStack>
        <Section variant="muted" :padding="1" :dividers="['top']" class="cd-example-controls">
          <HStack :gap="1" class="cd-example-controls-row">
            <TabList v-model:value="tab" size="sm">
              <Tab value="description" label="Description" />
              <Tab value="code" label="Code" />
              <Tab v-if="entry.registryItemPath" value="install" label="Install" />
            </TabList>
            <Button
              v-if="entry.source"
              label="Open in Playground"
              variant="ghost"
              size="sm"
              :href="playgroundHref" />
          </HStack>
        </Section>
        <Section variant="muted" :padding="panelPadding" class="cd-example-panel">
          <MarkdownText v-if="tab === 'description'" type="body" :children="entry.description || 'No description available.'" />
          <CodeExampleBlock
            v-else-if="tab === 'code'"
            :code="entry.source"
            language="tsx"
            has-copy-button
            container="section"
            width="100%" />
          <VStack v-else-if="entry.registryItemPath" :gap="2">
            <Text v-if="SHADCN_REGISTRY_IS_PREVIEW" type="supporting" color="secondary">
              This install URL expires with the draft preview.
            </Text>
            <CodeExampleBlock
              :code="installCommand"
              language="bash"
              has-copy-button
              container="section"
              width="100%" />
          </VStack>
        </Section>
      </Card>
    </ComponentPreviewTheme>
  </ExampleAnchor>
</template>

<style scoped>
.cd-example-card {
  width: 100%;
}
.cd-example-live {
  box-sizing: border-box;
  width: calc(100% + 10px);
  margin-inline: -5px;
  margin-block-start: -5px;
  padding: 5px;
  overflow: auto;
  min-height: 200px;
  display: flex;
  align-items: center;
  justify-content: safe center;
}
.cd-example-root {
  min-width: fit-content;
  width: 100%;
}
.cd-example-controls-row {
  justify-content: space-between;
  align-items: center;
}
.cd-example-panel {
  overflow: hidden;
}
</style>
