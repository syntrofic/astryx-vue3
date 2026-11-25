<script setup lang="ts">
import {AspectRatio} from '@syntrofic/core/AspectRatio';

withDefaults(defineProps<{
  src: string;
  alt: string;
  ratio: number;
  radius?: 'element' | 'container' | 'page';
}>(), {radius: 'container'});
</script>

<template>
  <AspectRatio :ratio="ratio" class="gallery-photo" :style="{borderRadius: `var(--radius-${radius})`}">
    <img class="gallery-photo__image" :src="src" :alt="alt" loading="lazy" />
  </AspectRatio>
</template>

<style scoped>
.gallery-photo { overflow: clip; }
.gallery-photo__image {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
}
</style>
