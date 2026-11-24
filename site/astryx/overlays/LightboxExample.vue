<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { computed, ref } from 'vue'
import { SButton, SGrid, SLightbox, SThumbnail, useLightbox } from '../../../src'
import type { LightboxMedia } from '../../../src'

const props = defineProps<{ example: string }>()
const path = '/astryx-assets/'
const coast: LightboxMedia = { id: 'coast', src: path + 'light-scene-horizontal-1.png', alt: 'Coastal shoreline with ocean waves',
  caption: 'A scenic coastline with waves rolling onto a sandy beach beneath a clear sky.' }
const photos: LightboxMedia[] = [
  { id: 'pack', src: path + 'Neutral-Backpack.png', alt: 'Backpack', caption: 'A backpack displayed on a neutral background.' },
  { id: 'building', src: path + 'building.png', alt: 'Modern building', caption: 'A modern building with a contemporary architectural design.' },
  coast,
  { id: 'lake', src: path + 'illustrative-vertical-1.png', alt: 'Illustrated lakeside landscape at sunset',
    caption: 'A stylized landscape illustration featuring pink clouds reflected over a calm lake at sunset.' },
]
const products: LightboxMedia[] = [
  ['Backpack', 'Backpack on a neutral background'],
  ['Blanket', 'Cozy blanket on a neutral background'],
  ['Headphones', 'Wireless headphones on a neutral background'],
  ['Tumbler', 'Stainless tumbler on a neutral background'],
  ['Wallet', 'Leather wallet on a neutral background'],
  ['Watch', 'Wristwatch on a neutral background'],
].map(([alt, caption]) => ({ id: alt.toLowerCase(), src: path + 'Neutral-' + alt + '.png', alt, caption }))
const video: LightboxMedia = { id: 'flower', src: path + 'Nature-1.mp4', alt: 'Flower blooming in time-lapse',
  caption: 'A flower blooming in time-lapse', type: 'video' }
const gallery = computed(() => props.example === 'LightboxGallery')
const hook = computed(() => props.example === 'LightboxHookUsage')
const zoom = computed(() => props.example === 'LightboxZoom')
const isVideo = computed(() => props.example === 'LightboxVideo')
const items = computed(() => gallery.value ? photos : products)
const current = computed(() => isVideo.value ? video : zoom.value
  ? { ...coast, caption: 'A scenic coastline. Double-click to zoom in and drag to pan.' } : coast)
const lightbox = useLightbox(() => ({ media: items.value }))
const open = ref(false)
</script>

<template>
  <template v-if="gallery || hook">
    <SGrid :columns="gallery ? 2 : 3" :width="gallery ? 136 : 304" max-width="100%" gap="var(--sy-astryx-spacing-2)">
      <template v-for="(photo, index) in items" :key="photo.id">
        <SThumbnail v-if="gallery" :src="photo.src" :alt="photo.alt" :label="photo.alt" actionable @activate="lightbox.open(index)" />
        <button v-else class="lightbox-image-trigger" type="button" :aria-label="photo.alt" v-bind="lightbox.getTriggerProps(index)">
          <img :src="photo.src" alt="" width="96" height="96" loading="lazy">
        </button>
      </template>
    </SGrid>
    <component :is="lightbox.element" />
  </template>
  <template v-else>
    <SThumbnail v-if="zoom" :src="coast.src" :alt="coast.alt" :label="coast.alt" actionable style="width: 64px" @activate="open = true" />
    <SButton v-else :label="isVideo ? 'Play video' : 'View image'" @click="open = true" />
    <SLightbox v-model:open="open" :media="current" :zoom="zoom" />
  </template>
</template>

<style scoped>
.lightbox-image-trigger { display: block; padding: 0; border: 0; background: transparent; cursor: pointer; }
.lightbox-image-trigger img { display: block; inline-size: 100%; max-inline-size: 96px; block-size: auto; aspect-ratio: 1; object-fit: cover; }
</style>
