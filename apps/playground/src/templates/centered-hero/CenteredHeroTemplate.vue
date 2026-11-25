<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {Section} from '@syntrofic/core/Section';
import {VStack} from '@syntrofic/core/Stack';
import GalleryHeroIntro from '../shared/GalleryHeroIntro.vue';
import GalleryPhoto from '../shared/GalleryPhoto.vue';
</script>

<template>
  <Layout>
    <template #content>
      <LayoutContent role="region" aria-label="Centered hero" :padding="6">
        <VStack :gap="10">
          <GalleryHeroIntro />
          <Section variant="transparent" :padding="0">
            <GalleryPhoto :ratio="16 / 9" radius="page" class="tpl-hero__frame"
              src="/template-assets/light-scene-horizontal-1.png" alt="A bright, colorful lifestyle scene" />
          </Section>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.tpl-hero__frame { max-inline-size: 1200px; margin-inline: auto; }
</style>
