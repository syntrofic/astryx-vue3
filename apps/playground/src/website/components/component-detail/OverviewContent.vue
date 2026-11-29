<script setup lang="ts">
import {computed} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {Heading, Text} from '@syntrofic/core/Text';
import {VStack} from '@syntrofic/core/Stack';
import {
  exampleAnchorId,
  hasInteractivePlayground,
  shadcnComponentItemPath,
  shadcnInstallCommand,
  SHADCN_REGISTRY_IS_PREVIEW,
  type ComponentEntry,
  type ComponentExamplePayload,
} from '../../data/componentLibrary';
import Anatomy from './Anatomy.vue';
import BestPractices from './BestPractices.vue';
import CodeExampleBlock from './CodeExampleBlock.vue';
import ComponentPreviewTheme from './ComponentPreviewTheme.vue';
import ExampleAnchor from './ExampleAnchor.vue';
import ExampleBlock from './ExampleBlock.vue';
import HookSignature from './HookSignature.vue';
import MarkdownText from './MarkdownText.vue';
import PropsTable from './PropsTable.vue';

/**
 * The Overview tab (or the whole body when a component has no tabs) —
 * mirrors `OverviewContent` in upstream ComponentDetailClient.tsx: showcase,
 * Usage section with the import statement, anatomy, best practices, hook
 * signature or props table, authored examples, and the canary shadcn section.
 */
const props = defineProps<{
  comp: ComponentEntry;
  pkg: string | undefined;
  pkgVersion: string | undefined;
  payload: ComponentExamplePayload | null;
}>();

const isHook = computed(() => props.comp.params != null);
const importCode = computed(() => {
  const importFrom = props.comp.importPath ?? `${props.pkg}/${props.comp.directory}`;
  return `import {${props.comp.moduleName}} from '${importFrom}'`;
});
const hasPlayground = computed(() => hasInteractivePlayground(props.comp));
const examples = computed(() => props.payload?.examples ?? []);
const showcase = computed(() => props.payload?.showcase ?? null);
const hasShowcase = computed(() => showcase.value != null);
const showcaseAnchor = computed(() => {
  const basename = showcase.value?.basename;
  return basename ? exampleAnchorId(basename) : undefined;
});
const hasExamplesSection = computed(() => examples.value.length > 0);
const shadcnCommand = computed(() => {
  if (!props.pkg) return '';
  return shadcnInstallCommand(
    shadcnComponentItemPath(props.pkg, props.comp.name, isHook.value, props.comp.registry as never),
  );
});
// The replication documents the canary line, matching the pinned upstream:
// CURRENT_TARGET === 'canary' && pkg && pkgVersion.
const showShadcnSection = computed(() => Boolean(props.pkg && props.pkgVersion));
</script>

<template>
  <VStack :gap="8" class="cd-overview-prose">
    <ExampleAnchor v-if="hasShowcase" :id="showcaseAnchor">
      <ComponentPreviewTheme>
        <Card variant="muted" :padding="0">
          <div class="cd-showcase-stage" v-html="showcase?.html ?? ''" />
        </Card>
      </ComponentPreviewTheme>
    </ExampleAnchor>

    <VStack v-if="comp.usage" :gap="4">
      <Heading :level="2" type="display-3">Usage</Heading>
      <MarkdownText type="large" weight="normal" :children="comp.usage.description" />
      <CodeExampleBlock :code="importCode" language="ts" width="100%" has-copy-button />
      <!-- Anatomy before best practices, matching the CLI's section order. -->
      <Anatomy v-if="comp.usage.anatomy?.length" :elements="comp.usage.anatomy" />
      <BestPractices v-if="comp.usage.bestPractices?.length" :items="comp.usage.bestPractices" />
    </VStack>

    <HookSignature
      v-if="isHook && comp.params && comp.returns"
      :params="comp.params"
      :returns="comp.returns"
      :type-defs="comp.typeDefs" />

    <PropsTable
      v-if="!isHook && !hasPlayground && comp.props.length > 0"
      :props="comp.props"
      heading="Props" />

    <template v-if="hasExamplesSection">
      <VStack :gap="4">
        <Heading :level="2" type="display-3">Examples</Heading>
        <Text type="large" weight="normal">Common configurations, variations, and states.</Text>
      </VStack>
      <VStack :gap="10">
        <ExampleBlock
          v-for="example in examples"
          :key="example.anchorId"
          :entry="example"
          :component-name="comp.name" />
      </VStack>
    </template>

    <template v-if="showShadcnSection">
      <Divider />
      <VStack :gap="2">
        <Heading :level="2" type="display-3">Use with shadcn</Heading>
        <MarkdownText type="body" children="Already using the shadcn registry workflow? Install the real Astryx package and a local public re-export. Component implementation source stays in Astryx." />
        <Text v-if="SHADCN_REGISTRY_IS_PREVIEW" type="supporting" color="secondary">
          This install URL expires with the draft preview.
        </Text>
        <CodeExampleBlock :code="shadcnCommand" language="bash" width="100%" has-copy-button />
      </VStack>
    </template>
  </VStack>
</template>

<style scoped>
/* Match the docs article body treatment (16px / 1.75) scoped to the Overview
   prose, mirroring upstream's overviewProse type-scale override. */
.cd-overview-prose {
  font-size: 1rem;
  line-height: 1.75;
}
/* Upstream showcase stage: 16:9 flex stage with inline gutters. */
.cd-showcase-stage {
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: auto;
  display: flex;
  align-items: center;
  justify-content: safe center;
}
.cd-showcase-stage::before,
.cd-showcase-stage::after {
  content: '';
  flex-grow: 0;
  flex-shrink: 0.5;
  flex-basis: var(--spacing-4);
  min-width: 0;
}
@media (max-width: 768px) {
  .cd-showcase-stage {
    aspect-ratio: auto;
    min-height: 160px;
  }
}
</style>
