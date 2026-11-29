<script setup lang="ts">
/**
 * 可锚点链接的章节标题 —— 移植上游 apps/docsite/src/components/docs/AnchorHeading.tsx。
 * Heading + 悬停/聚焦显现的复制链接按钮；复制内容为 hash 路由深链。
 */
import {ref} from 'vue';
import {Heading, type HeadingLevel, type HeadingType} from '@syntrofic/core/Text';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {Link2, Check} from './lucideIcons';

const props = withDefaults(defineProps<{
  id: string;
  level: HeadingLevel;
  type?: HeadingType;
  title: string;
}>(), {type: undefined});

const copied = ref(false);

function handleCopy(): void {
  if (typeof window === 'undefined') return;
  const url = `${window.location.origin}${window.location.pathname}${window.location.search}${window.location.hash.replace(/^#[^#]*/, '')}#${props.id}`;
  const hashRoute = `${window.location.hash.replace(/^#([^#]*).*/, '$1')}`;
  // hash 路由深链：保留 `#/docs/<slug>` 部分，替换/追加 fragment
  const routeMatch = /^#([^#]*)/.exec(window.location.hash);
  const routePart = routeMatch ? routeMatch[1] : '';
  const deepHash = `#${routePart}#${props.id}`;
  const deepUrl = `${window.location.origin}${window.location.pathname}${window.location.search}${deepHash}`;
  void url;
  void hashRoute;
  window.history.replaceState(null, '', deepHash);
  void navigator.clipboard?.writeText(deepUrl).then(() => {
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 1500);
  });
}
</script>

<template>
  <div :id="id" class="docs-anchor-heading">
    <Heading :level="level" :type="type">{{ title }}</Heading>
    <span class="docs-anchor-heading__reveal">
      <IconButton
        size="sm"
        variant="ghost"
        :label="`Copy link to &quot;${title}&quot;`"
        :tooltip="copied ? 'Copied' : 'Copy link'"
        @click="handleCopy">
        <template #icon><Icon :icon="copied ? Check : Link2" size="sm" /></template>
      </IconButton>
    </span>
  </div>
</template>
