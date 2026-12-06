<script setup lang="ts">
/**
 * 包文档页 —— 移植上游 apps/docsite PackageStubPage：
 * PackageActions + Divider + README markdown（标题 display-3，id 与大纲对齐）。
 */
import {computed, h} from 'vue';
import {VStack} from '@syntrofic/core/Layout';
import {Heading} from '@syntrofic/core/Text';
import {Divider} from '@syntrofic/core/Divider';
import {Markdown} from '@syntrofic/core/Markdown';
import {parseOutlineFromMarkdown} from '@syntrofic/core/Outline';
import DocPageLayout from './DocPageLayout.vue';
import PackageActions from './PackageActions.vue';
import {vPortStems} from './portStem';

const props = defineProps<{
  name: string;
  version: string;
  description?: string;
  canaryOnly: boolean;
  body: string;
}>();

const MAX_OUTLINE_LEVEL = 3;

const outline = computed(() =>
  parseOutlineFromMarkdown(props.body)
    .filter(item => item.level <= MAX_OUTLINE_LEVEL)
    .map(item => ({id: item.id, label: item.label, level: item.level})),
);

/** 上游 MarkdownHeading：level ≤2 用 display-3，其余默认标题样式。 */
function MarkdownHeading(
  headingProps: {level?: number; id?: string},
  {slots}: {slots: {default?: () => unknown}},
) {
  const level = headingProps.level ?? 2;
  return h(
    Heading,
    {
      level,
      type: level <= 2 ? 'display-3' : undefined,
      id: headingProps.id,
    },
    () => slots.default?.(),
  );
}
MarkdownHeading.props = ['level', 'id'];

const markdownComponents = {heading: MarkdownHeading};
</script>

<template>
  <DocPageLayout :title="name" :description="description" :outline="outline">
    <VStack v-port-stems :gap="10" align="start" width="100%" class="docs-readme">
      <PackageActions :name="name" :version="version" :canary-only="canaryOnly" />
      <Divider width="100%" />
      <!-- key: v-port-stems splits text nodes; remount on a new package body. -->
      <Markdown :key="body" :children="body" :components="markdownComponents" :content-width="800" />
    </VStack>
  </DocPageLayout>
</template>
