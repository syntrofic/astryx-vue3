<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {mixedPhotos} from '../shared/galleryData';
import GalleryPhoto from '../shared/GalleryPhoto.vue';

const photos = [mixedPhotos[0], mixedPhotos[2], mixedPhotos[3], mixedPhotos[4], mixedPhotos[1]];
</script>

<template>
  <Layout height="fill" :content-width="1400">
    <template #content>
      <LayoutContent role="region" aria-label="Mixed gallery" :padding="6">
        <VStack :gap="6" class="mixed-gallery">
          <VStack :gap="2" h-align="center">
            <Heading :level="1" justify="center">Make every day a little more delightful, one detail at a time.</Heading>
            <Text type="body" justify="center">
              We believe the smallest details are the ones that matter most. That's what turns an ordinary day into
              something worth remembering.
            </Text>
          </VStack>
          <div class="mixed-gallery__grid">
            <GalleryPhoto v-for="(photo, index) in photos" :key="photo.src"
              :src="photo.src" :alt="photo.title" :ratio="index === 0 ? 3 : 3 / 2"
              radius="element" :class="{'mixed-gallery__hero': index === 0}" />
          </div>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.mixed-gallery { container: gallery / inline-size; }
.mixed-gallery__grid {
  display: grid;
  gap: var(--spacing-3);
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.mixed-gallery__hero { grid-column: span 2; }
@container gallery (max-width: 720px) {
  .mixed-gallery__grid { grid-template-columns: minmax(0, 1fr); }
  .mixed-gallery__hero {
    grid-column: 1 / -1;
    aspect-ratio: 3 / 2;
  }
}
</style>
