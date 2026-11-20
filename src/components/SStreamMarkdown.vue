<script setup lang="ts">
import SMarkdown from './SMarkdown.vue'
import type { MarkdownDisplayOptions } from '../internal/markdown-content'

withDefaults(defineProps<MarkdownDisplayOptions & { source: string; streaming?: boolean }>(), { streaming: true, copyCode: true })
</script>

<template>
  <SMarkdown v-bind="$props"><template v-if="$slots.footer" #footer="state"><slot name="footer" v-bind="state" /></template></SMarkdown>
</template>
