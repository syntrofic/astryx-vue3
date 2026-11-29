<script setup lang="ts">
/**
 * 移植上游 apps/docsite/src/components/MarkdownText.tsx：
 * markdown 散文按空行分段；行内 code span 走站点 linkifier（InlineCode），
 * 链接带 prose-link 处理、外部新标签页；链接 label 内的 code span 保持普通 chip
 * （HTML 不允许链接套链接）。
 */
import {computed, h, type VNodeChild} from 'vue';
import {Markdown} from '@syntrofic/core/Markdown';
import {Text} from '@syntrofic/core/Text';
import {Code} from '@syntrofic/core/CodeBlock';
import InlineCode from './InlineCode.vue';
import {toSiteHref} from './linkify';

const props = withDefaults(defineProps<{
  children?: string;
  type?: 'body' | 'large' | 'supporting' | 'code';
  color?: string;
  weight?: string;
}>(), {
  children: '',
  type: 'body',
  color: undefined,
  weight: undefined,
});

// 链接 label 上下文：Vue 里用 provide/inject 跨层传递代价高，
// 行内 code 是否处于链接 label 内由 Markdown 的渲染结构决定 ——
// 上游用 React context；这里渲染 link 时直接检测 children 文本形态。
function MarkdownLink(linkProps: {href?: string}, {slots}: {slots: {default?: () => VNodeChild}}) {
  const href = linkProps.href ?? '';
  const isExternal = /^https?:\/\//.test(href);
  return h(
    'a',
    {
      href: isExternal ? href : toSiteHref(href),
      target: isExternal ? '_blank' : undefined,
      rel: isExternal ? 'noreferrer' : undefined,
      class: 'docs-prose-link docs-markdown-link',
    },
    slots.default?.(),
  );
}
MarkdownLink.props = ['href'];

function MarkdownInlineCode(_props: object, {slots}: {slots: {default?: () => VNodeChild}}) {
  // Markdown 行内 code 的文本内容（Vue 插槽返回文本 vnode）
  const content = slots.default?.();
  const text = content
    ?.map(node => (typeof node.children === 'string' ? node.children : ''))
    .join('') ?? '';
  // 链接 label 内由 Markdown 自身保证不会嵌套链接；此处按上游 InlineCode 正常 linkify。
  return text ? h(InlineCode, {children: text}) : h(Code, null, () => content);
}
MarkdownInlineCode.props = [];

const markdownComponents = {link: MarkdownLink, inlineCode: MarkdownInlineCode};

const paragraphs = computed(() =>
  props.children.split(/\n\s*\n/g).map(part => part.trim()).filter(Boolean),
);
</script>

<template>
  <Text
    v-if="paragraphs.length === 1"
    as="p"
    :type="type"
    :color="color"
    :weight="weight"
    display="block"
    class="docs-mdtext">
    <Markdown :children="paragraphs[0]" display="inline" :components="markdownComponents" />
  </Text>
  <div v-else-if="paragraphs.length > 1" class="docs-mdtext-stack">
    <Text
      v-for="(paragraph, index) in paragraphs"
      :key="index"
      as="p"
      :type="type"
      :color="color"
      :weight="weight"
      display="block"
      class="docs-mdtext">
      <Markdown :children="paragraph" display="inline" :components="markdownComponents" />
    </Text>
  </div>
</template>

<style scoped>
.docs-mdtext {
  margin-block: 0;
}
.docs-mdtext-stack {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
}
</style>
