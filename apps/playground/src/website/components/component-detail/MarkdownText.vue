<script setup lang="ts">
import {computed, h, type VNodeChild} from 'vue';
import {Link} from '@syntrofic/core/Link';
import {Markdown} from '@syntrofic/core/Markdown';
import {Text} from '@syntrofic/core/Text';
import {toSiteHref} from '../docs/linkify';
import '../docs/docs.css';

const props = withDefaults(defineProps<{
  children?: string;
  type?: 'body' | 'large' | 'supporting' | 'code';
  weight?: string;
  color?: string;
}>(), {
  children: '',
  type: 'body',
});
// Upstream docsite renders prose links with the Astryx Link component
// (external ones in a new tab), not Markdown's bare anchor.
function MarkdownLink(linkProps: {href?: string}, {slots}: {slots: {default?: () => VNodeChild}}) {
  const href = linkProps.href ?? '';
  const isExternal = /^https?:\/\//.test(href);
  return h(
    Link,
    {type: 'inherit', hasUnderline: true, class: 'docs-prose-link', ...(isExternal ? {href, target: '_blank', rel: 'noreferrer noopener'} : {href: toSiteHref(href)})},
    () => slots.default?.(),
  );
}
MarkdownLink.props = ['href'];
const markdownComponents = {link: MarkdownLink};

const paragraphs = computed(() => props.children.split(/\n\s*\n/g).map(part => part.trim()).filter(Boolean));
</script>

<template>
  <div class="cd-markdown-text">
    <Text
      v-for="(paragraph, index) in paragraphs"
      :key="index"
      :as="type === 'code' ? 'span' : 'p'"
      :type="type"
      :weight="weight"
      :color="color"
      display="block">
      <!-- Official Best practices leave bare URLs as plain text (no GFM
           autolink). Autolinking them through Link (inline-flex) inserted
           a break after '(' and added a 28px mobile cascade. Explicit
           markdown links still render through MarkdownLink. -->
      <Markdown :children="paragraph" display="inline" :components="markdownComponents" />
    </Text>
  </div>
</template>

<style scoped>
.cd-markdown-text {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  max-width: 100%;
  min-width: 0;
}
.cd-markdown-text :deep(p) {
  margin: 0;
}
.cd-markdown-text :deep(code) {
  font-family: var(--font-family-code);
}
</style>
