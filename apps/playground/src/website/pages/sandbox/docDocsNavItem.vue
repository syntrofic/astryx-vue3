<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {docDocsIcon} from './docDocsIcons';
withDefaults(defineProps<{label: string; active?: boolean; indent?: number; expandable?: boolean; expanded?: boolean}>(), {indent: 0});
defineEmits<{click: []}>();
</script>

<template>
  <button type="button" class="doc-docs-item" :style="{paddingInlineStart: (12 + indent * 16) + 'px'}"
    :aria-current="active ? 'page' : undefined" :aria-expanded="expandable ? expanded : undefined" @click="$emit('click')">
    <component :is="docDocsIcon('aa', 16)" class="doc-docs-item__mark" />
    <span class="doc-docs-item__label">{{ label }}</span>
    <span v-if="expandable" class="doc-docs-item__arrow" :class="{'doc-docs-item__arrow--closed': !expanded}">
      <component :is="docDocsIcon('chevronDown', 14)" />
    </span>
  </button>
</template>

<style scoped>
.doc-docs-item { display: flex; align-items: center; border: 0; gap: 8px; padding: 7px 12px; cursor: pointer; border-radius: 6px; margin: 1px 8px; width: calc(100% - 16px); background: transparent; color: var(--color-text-primary); text-align: start; font: inherit; font-size: 14px; transition: background-color 150ms ease; user-select: none; }
.doc-docs-item:hover { background: var(--color-overlay-hover, rgba(0,0,0,.04)); }
.doc-docs-item[aria-current] { background: color-mix(in srgb, var(--color-accent, #0066ff) 8%, transparent); color: var(--color-text-accent, #0066ff); font-weight: 600; }
.doc-docs-item__mark { flex-shrink: 0; opacity: .55; }
.doc-docs-item[aria-current] .doc-docs-item__mark { opacity: 1; }
.doc-docs-item__arrow { display: flex; opacity: .5; transition: transform 200ms ease; }
.doc-docs-item__arrow--closed { transform: rotate(-90deg); }
.doc-docs-item__label { flex: 1; }
</style>
