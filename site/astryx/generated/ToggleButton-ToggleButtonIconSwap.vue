<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SStack, SText, SToggleButton } from '../../../src'

const isFavorited = ref(false)
const isBookmarked = ref(true)
const isMuted = ref(false)

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SText type="supporting" color="secondary">Outline → solid icon swap on press</SText>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
      <SToggleButton label="Favorite" icon="template:star" pressed-icon="template:24-solid:star" :icon-only="true" v-model="isFavorited" />
      <SToggleButton label="Bookmark" icon="template:bookmark" pressed-icon="template:24-solid:bookmark" :icon-only="true" v-model="isBookmarked" />
      <SToggleButton :label="isMuted ? &quot;Unmute notifications&quot; : &quot;Mute notifications&quot;" icon="template:notification" pressed-icon="template:notification-off" :icon-only="true" v-model="isMuted" />
    </SStack>
  </SStack>
</template>
