<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, ref} from 'vue';
import {Center} from '@syntrofic/core/Center';
import {Grid} from '@syntrofic/core/Grid';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {Section} from '@syntrofic/core/Section';
import {VStack} from '@syntrofic/core/Stack';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Heading, Text} from '@syntrofic/core/Text';
import {classicPhotos} from '../shared/galleryData';
import GalleryPhoto from '../shared/GalleryPhoto.vue';

const columns = {minWidth: 260, repeat: 'fit'} as const;
const filter = ref('all');
const filters = [
  {value: 'all', label: 'All'},
  {value: 'lifestyle', label: 'Lifestyle'},
  {value: 'scene', label: 'Scenery'},
  {value: 'home', label: 'Home'},
];
const photos = computed(() => filter.value === 'all'
  ? classicPhotos
  : classicPhotos.filter(photo => photo.category === filter.value));
</script>

<template>
  <Layout height="fill">
    <template #content>
      <LayoutContent role="region" aria-label="Classic gallery" :padding="0">
        <Center axis="horizontal">
          <VStack :gap="8" class="classic-gallery">
            <Center axis="horizontal">
              <Section variant="transparent" :max-width="680" :padding="0">
                <VStack :gap="4" h-align="center" class="classic-gallery__header">
                  <VStack :gap="2" h-align="center">
                    <Heading :level="1">Make every day a little more delightful, one detail at a time.</Heading>
                    <Text type="body" color="secondary">
                      We believe the smallest details are the ones that matter most. A little color, a thoughtful touch,
                      a moment that catches your eye and makes you pause; that's what turns an ordinary day into something
                      worth remembering.
                    </Text>
                  </VStack>
                  <TabList v-model:value="filter" aria-label="Photo category">
                    <Tab v-for="option in filters" :key="option.value" v-bind="option" />
                  </TabList>
                </VStack>
              </Section>
            </Center>
            <Grid :columns="columns" :gap="4">
              <GalleryPhoto v-for="photo in photos" :key="photo.src" :src="photo.src" :alt="photo.alt" :ratio="3 / 2" />
            </Grid>
          </VStack>
        </Center>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.classic-gallery {
  box-sizing: border-box;
  max-inline-size: 1200px;
  inline-size: 100%;
  padding: var(--spacing-8) var(--spacing-6);
}
.classic-gallery__header { text-align: center; }
</style>
