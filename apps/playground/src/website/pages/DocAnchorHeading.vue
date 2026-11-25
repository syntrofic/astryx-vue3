<script setup lang="ts">
// Adapted from Astryx v0.7.17 AnchorHeading.tsx, © Meta Platforms, Inc. and affiliates (MIT).
import {computed, h} from 'vue';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {useClipboardCopy} from '@syntrofic/core/internal/clipboard-copy';
import {shellIcon} from '../../templates/shared/shellIcons';
import {docPath} from '../data/docCatalog';

const props = defineProps<{section?: string; slug: string; level: number; title: string}>();
const copied = 'Copied';
const failed = 'Failed to copy link';
const {copy, isCopied, isFailed} = useClipboardCopy({
  announce: copied, announceFailure: failed, resetAfterMs: 1500,
});
const feedback = computed(() => isCopied.value ? copied : isFailed.value ? failed : 'Copy link');
const linkIcon = shellIcon('LinkIcon');
const icon = computed(() => h(Icon, {icon: isCopied.value ? 'check' : isFailed.value ? 'close' : linkIcon, size: 'sm'}));

function copySection(): void {
  if (!props.section) return;
  const url = new URL(window.location.href);
  url.hash = docPath(props.slug, props.section);
  void copy(url.href);
}
</script>

<template>
  <div class="s-doc-anchor-heading">
    <component :is="`h${level}`">{{ title }}</component>
    <span v-if="section" class="s-doc-anchor-heading__copy">
      <IconButton size="sm" variant="ghost" :label="`Copy link to ${title}`"
        :tooltip="feedback" :icon="icon" @click="copySection" />
    </span>
  </div>
</template>

<style scoped>
.s-doc-anchor-heading {
  display: flex;
  align-items: baseline;
  gap: var(--spacing-2);
}
.s-doc-anchor-heading__copy {
  display: inline-flex;
  flex-shrink: 0;
  transition: opacity var(--duration-fast) var(--ease-standard);
}
@media (hover: hover) {
  .s-doc-anchor-heading__copy { opacity: 0; }
  .s-doc-anchor-heading:hover .s-doc-anchor-heading__copy,
  .s-doc-anchor-heading:focus-within .s-doc-anchor-heading__copy { opacity: 1; }
}
</style>
