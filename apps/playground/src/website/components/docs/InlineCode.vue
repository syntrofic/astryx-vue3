<script setup lang="ts">
/**
 * 行内代码 chip —— 移植上游 apps/docsite/src/components/InlineCode.tsx。
 * span 被 linkifier 认领（组件名/`<Name>`/`astryx docs <topic>`）时包成链接 chip，
 * 否则渲染普通 Code chip。
 */
import {computed} from 'vue';
import {Code} from '@syntrofic/core/CodeBlock';
import {Text} from '@syntrofic/core/Text';
import {linkifyCode, toSiteHref} from './linkify';
import {withPortStems} from './portStem';

const PortText = (props: {text: string}) => withPortStems(props.text);
PortText.props = ['text'];

const props = defineProps<{children: string}>();
const href = computed(() => {
  const upstream = linkifyCode(props.children);
  return upstream == null ? null : toSiteHref(upstream);
});
</script>

<template>
  <a v-if="href" :href="href" class="docs-prose-link docs-prose-link--chip docs-inline-code-link">
    <Text as="span" type="body" display="block"><Code><PortText :text="children" /></Code></Text>
  </a>
  <Code v-else><PortText :text="children" /></Code>
</template>

<style scoped>
.docs-inline-code-link {
  color: var(--color-text-accent);
}
</style>
