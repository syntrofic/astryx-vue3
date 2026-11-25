<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Grid} from '@syntrofic/core/Grid';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {VStack} from '@syntrofic/core/Stack';
import {heroPhotos} from '../shared/galleryData';
import GalleryHeroIntro from '../shared/GalleryHeroIntro.vue';
import GalleryPhoto from '../shared/GalleryPhoto.vue';

const columns = {minWidth: 200, repeat: 'fit'} as const;
</script>

<template>
  <Layout>
    <template #content>
      <LayoutContent role="region" aria-label="Gallery hero" :padding="6">
        <VStack :gap="10">
          <GalleryHeroIntro />
          <Grid :columns="columns" :gap="4">
            <GalleryPhoto v-for="photo in heroPhotos" :key="photo.src" v-bind="photo" :ratio="4 / 5" />
          </Grid>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>
