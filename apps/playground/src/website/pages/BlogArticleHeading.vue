<script setup lang="ts">
// The blog renderer retains Astryx heading IDs and visual structure.
// The copy action writes the Playground's hash route and its section.
import {computed, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {useClipboardCopy} from '@syntrofic/core/internal/clipboard-copy';
import {themeProps} from '@syntrofic/core/utils';
import {currentPath} from '../router';

const props = defineProps<{level: number; id?: string}>();
const heading = ref<HTMLElement | null>(null);
const depthClass = computed(() => `astryx-markdown__heading-depth-${Math.max(1, props.level - 1)}`);
const copied = 'Link copied to clipboard';
const failed = 'Failed to copy value to clipboard';
const {copy, isCopied, isFailed} = useClipboardCopy({
  announce: copied,
  announceFailure: failed,
  resetAfterMs: 1500,
});
const label = computed(() => {
  if (isFailed.value) return failed;
  if (isCopied.value) return copied;
  return `Copy link to ${heading.value?.textContent?.trim() || props.id}`;
});

function copyHeading(): void {
  if (!props.id) return;
  const url = new URL(window.location.href);
  const path = currentPath.value.split('#', 1)[0];
  url.hash = `${path}#${encodeURIComponent(props.id)}`;
  void copy(url.href);
}
</script>

<template>
  <div v-if="id" class="astryx-markdown__heading-links-row blog-heading"
    :class="[depthClass, `astryx-markdown__heading-links-level-${level}`, 'astryx-markdown__heading-links-density-default']">
    <component :is="`h${level}`" :id="id" ref="heading" tabindex="-1"
      v-bind="themeProps('markdown-heading', {density: 'default', level})"
      :class="[depthClass, 'astryx-markdown__heading-links-heading']">
      <slot />
    </component>
    <span class="astryx-markdown__heading-links-control-slot">
      <span class="astryx-markdown__heading-links-baseline-probe" aria-hidden="true">#</span>
      <Button :label="label" variant="ghost" size="sm" is-icon-only
        class="astryx-markdown__heading-links-copy-button blog-heading__copy" @click="copyHeading">
        <template #icon>
          <span aria-hidden="true" class="astryx-markdown__heading-links-glyph">
            <Icon v-if="isCopied || isFailed" :icon="isFailed ? 'close' : 'check'" size="sm" />
            <template v-else>#</template>
          </span>
        </template>
      </Button>
    </span>
  </div>
  <component v-else :is="`h${level}`" :class="depthClass"
    v-bind="themeProps('markdown-heading', {density: 'default', level})">
    <slot />
  </component>
</template>

<style scoped>
@media (hover: hover) and (pointer: fine) {
  .blog-heading__copy { opacity: 0; }
  .blog-heading:hover .blog-heading__copy,
  .blog-heading:focus-within .blog-heading__copy { opacity: 1; }
}
</style>
