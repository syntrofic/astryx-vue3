<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SStack, SToggleButton } from '../../../src'

const isFavorited = ref(false)
const isBookmarked = ref(true)
const isMuted = ref(false)

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
    <SToggleButton label="Favorite" icon="template:star" pressed-icon="template:24-solid:star" :icon-only="true" v-model="isFavorited" />
    <SToggleButton label="Bookmark" icon="template:bookmark" pressed-icon="template:24-solid:bookmark" :icon-only="true" v-model="isBookmarked" />
    <SToggleButton label="Notifications" icon="template:notification" pressed-icon="template:notification-off" v-model="isMuted">Notifications</SToggleButton>
  </SStack>
</template>
