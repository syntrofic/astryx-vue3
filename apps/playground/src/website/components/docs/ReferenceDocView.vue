<script setup lang="ts">
/**
 * 参考文档视图 —— 移植上游 apps/docsite/src/components/docs/ReferenceDocView.tsx。
 * sections 直接作为文章 VStack 的子项（display: contents）；每节 display-3 H2 锚点标题；
 * 连续 do/dont 列表合并为一个 BestPracticesBlock；
 * 整节都是 do/dont 时整节由 BestPracticesBlock 接管（无重复标题）。
 */
import {computed} from 'vue';
import {VStack} from '@syntrofic/core/Layout';
import AnchorHeading from './AnchorHeading.vue';
import ContentBlockRenderer, {type DocsContentBlock} from './ContentBlockRenderer.vue';
import BestPracticesBlock from './BestPracticesBlock.vue';
import {buildOutline, normalizeHeadingLevel} from './docOutline';
import {linkifyDocSections} from './linkify';

export interface DocsSection {
  id?: string;
  title: string;
  anchor?: string;
  content: DocsContentBlock[];
}

const props = withDefaults(defineProps<{
  sections: DocsSection[];
  /** 链接化的组件/hook 名（上游 componentNames）。 */
  componentNames?: string[];
  /** 上游 sectionOverrides：章节标题 → 自定义接管组件。 */
  sectionOverrides?: Record<string, {component: unknown; props?: Record<string, unknown>}>;
}>(), {
  componentNames: () => [],
  sectionOverrides: undefined,
});

const linkified = computed(() =>
  linkifyDocSections(props.sections, props.componentNames) as DocsSection[],
);

const outlineData = computed(() => buildOutline(linkified.value));

// 暴露给 DocPageLayout 使用
const outline = computed(() => outlineData.value.outline);
defineExpose({outline});

function isDoDontList(block: DocsContentBlock): boolean {
  return block.type === 'list' && (block.style === 'do' || block.style === 'dont');
}

function isDoDontSection(section: DocsSection): boolean {
  return section.content.length > 0 && section.content.every(isDoDontList);
}

function guidanceItems(blocks: DocsContentBlock[]) {
  // Upstream flattens every item in each do/don't list. The list block is a
  // grouping construct in the authored docs data, not a one-row practice.
  return blocks.flatMap(block =>
    (block.items ?? []).map(description => ({
      guidance: block.style === 'do',
      description,
    })),
  );
}

interface RenderUnit {
  kind: 'block' | 'practices';
  key: string;
  block?: DocsContentBlock;
  blockIndex?: number;
  items?: {guidance: boolean; description: string}[];
}

/** 与上游同序：连续 do/dont 列表合并为一个 BestPracticesBlock。 */
function unitsForSection(sectionIndex: number, section: DocsSection): RenderUnit[] {
  const units: RenderUnit[] = [];
  let pending: DocsContentBlock[] = [];
  const flush = () => {
    if (pending.length > 0) {
      units.push({
        kind: 'practices',
        key: `${sectionIndex}-bp-${units.length}`,
        items: guidanceItems(pending),
      });
      pending = [];
    }
  };
  section.content.forEach((block, blockIndex) => {
    if (isDoDontList(block)) {
      pending.push(block);
      return;
    }
    flush();
    units.push({kind: 'block', key: `${sectionIndex}:${blockIndex}`, block, blockIndex});
  });
  flush();
  return units;
}

function headingBlockId(sectionIndex: number, blockIndex: number): string | undefined {
  return outlineData.value.blockIds.get(`${sectionIndex}:${blockIndex}`);
}

function sectionId(sectionIndex: number, section: DocsSection): string {
  // 数据快照已带上游权威 anchor（含重复标题 -2 去重），优先使用；
  // 缺失时退回 buildOutline 的现场计算结果。
  return section.anchor ?? outlineData.value.sectionIds[sectionIndex] ?? 'section';
}

function overrideFor(section: DocsSection) {
  return props.sectionOverrides?.[section.title];
}
</script>

<template>
  <div class="docs-reference-view">
    <template v-for="(section, sectionIndex) in linkified" :key="sectionIndex">
      <component
        v-if="overrideFor(section)"
        :is="overrideFor(section)!.component"
        v-bind="overrideFor(section)!.props ?? {}"
        :section="section"
        :section-id="sectionId(sectionIndex, section)" />
      <VStack
        v-else-if="isDoDontSection(section)"
        :gap="4"
        width="100%"
        :class="['docs-section', `docs-section--${sectionId(sectionIndex, section)}`]" >
        <AnchorHeading
          :id="sectionId(sectionIndex, section)"
          :level="2"
          type="display-3"
          :title="section.title" />
        <BestPracticesBlock :items="guidanceItems(section.content)" />
      </VStack>
      <VStack
        v-else
        :gap="4"
        width="100%"
        :class="['docs-section', `docs-section--${sectionId(sectionIndex, section)}`]" >
        <AnchorHeading
          :id="sectionId(sectionIndex, section)"
          :level="2"
          type="display-3"
          :title="section.title" />
        <template v-for="unit in unitsForSection(sectionIndex, section)" :key="unit.key">
          <BestPracticesBlock v-if="unit.kind === 'practices'" :items="unit.items ?? []" />
          <AnchorHeading
            v-else-if="unit.block?.type === 'heading' && unit.block.text"
            :id="headingBlockId(sectionIndex, unit.blockIndex ?? 0) ?? ''"
            :level="normalizeHeadingLevel(unit.block.level)"
            :title="unit.block.text" />
          <ContentBlockRenderer v-else-if="unit.block" :block="unit.block" />
        </template>
      </VStack>
    </template>
  </div>
</template>

<style scoped>
/* Sections are direct children of the article stack, as in the official page. */
.docs-reference-view { display: contents; }
</style>
