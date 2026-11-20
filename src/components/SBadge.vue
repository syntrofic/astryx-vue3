<script setup lang="ts">
import type { BadgeTone } from '../types'

withDefaults(defineProps<{ tone?: BadgeTone; dot?: boolean }>(), { tone: 'neutral' })
</script>

<template>
  <span class="sy-badge" :data-tone="tone">
    <span v-if="dot" class="sy-badge__dot" aria-hidden="true" />
    <slot />
  </span>
</template>
