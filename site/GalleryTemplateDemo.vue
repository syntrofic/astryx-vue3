<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, ref } from 'vue'
import { SAspectRatio, SButton, SGrid, SHeading, SIcon, SLayout, SLayoutContent, SSeparator, SStack, STabs, SText } from '../src'
import galleries from './astryx-gallery-images.json'

const props = defineProps<{ kind: string }>()
const tabs = [{ value: 'all', label: 'All' }, { value: 'lifestyle', label: 'Lifestyle' }, { value: 'scene', label: 'Scenery' }, { value: 'home', label: 'Home' }]
const selected = ref('all')
const photos = computed(() => selected.value === 'all' ? galleries['classic-gallery'] : galleries['classic-gallery'].filter(photo => photo.category === selected.value))
const stats = [{ value: '12k+', label: 'Photos' }, { value: '350+', label: 'Projects' }, { value: '8yrs', label: 'Experience' }]
const side = computed(() => props.kind === 'side-gallery')
const classic = computed(() => props.kind === 'classic-gallery')
const mixed = computed(() => props.kind === 'mixed-gallery')
</script>

<template>
  <SLayout :content-width="classic ? 1200 : side || mixed ? 1400 : undefined">
    <template #content>
      <SLayoutContent role="main" :padding-inline="24" :padding-block="classic ? 32 : 24">
        <SText v-if="kind === 'blank'" as="h1" type="large">New Page</SText>
        <div v-else-if="classic" class="classic-gallery">
            <SStack direction="vertical" align="center" :gap="8" :max-width="680" class="gallery-intro">
              <SHeading :level="1" align="center">Make every day a little more delightful, one detail at a time.</SHeading>
              <SText type="body" color="secondary" align="center">We believe the smallest details are the ones that matter most. A little color, a thoughtful touch, a moment that catches your eye and makes you pause; that's what turns an ordinary day into something worth remembering.</SText>
            </SStack>
          <STabs v-model="selected" :tabs="tabs" label="Gallery categories" :keyboard-hint="false" indicator="line">
          <template #panel>
            <SGrid class="gallery-results" :min-column-width="260" :gap="16">
              <SAspectRatio v-for="photo in photos" :key="photo.src" :ratio="3 / 2" class="gallery-picture gallery-picture--container">
                <img :src="photo.src" :alt="photo.alt" />
              </SAspectRatio>
            </SGrid>
          </template>
          </STabs>
        </div>
        <SStack v-else-if="mixed" direction="vertical" :gap="24" class="mixed-gallery">
          <SStack direction="vertical" :gap="8" align="center">
            <SHeading :level="1" align="center">Make every day a little more delightful, one detail at a time.</SHeading>
            <SText type="body" align="center">We believe the smallest details are the ones that matter most. That's what turns an ordinary day into something worth remembering.</SText>
          </SStack>
          <div class="mixed-gallery__grid">
            <SAspectRatio v-for="(photo, index) in galleries['mixed-gallery']" :key="photo.src" :ratio="index ? 3 / 2 : 3"
              class="gallery-picture" :class="{ 'mixed-gallery__hero': !index }">
              <img :src="photo.src" :alt="photo.alt" />
            </SAspectRatio>
          </div>
        </SStack>
        <div v-else-if="side" class="side-gallery">
          <div class="side-gallery__content">
            <SStack direction="vertical" :gap="24">
              <SStack direction="vertical" :gap="12">
                <SText type="supporting" color="secondary" weight="semibold">COLORFUL</SText>
                <SHeading :level="1">Make every day a little more delightful, one small detail at a time.</SHeading>
                <SText type="body" color="secondary">The smallest details are the ones that matter most. A little color that catches your eye and makes you pause; that's what turns an ordinary day into something worth remembering.</SText>
              </SStack>
              <SStack direction="horizontal"><SButton label="Explore" variant="primary" href="#" /></SStack>
              <SStack direction="vertical" :gap="16">
                <SSeparator />
                <SStack direction="horizontal" :gap="24" wrap>
                  <SStack v-for="stat in stats" :key="stat.label" direction="vertical">
                    <SText type="large" weight="bold">{{ stat.value }}</SText><SText type="supporting">{{ stat.label }}</SText>
                  </SStack>
                </SStack>
              </SStack>
            </SStack>
            <SGrid :columns="3" :gap="12">
              <SAspectRatio v-for="photo in galleries['side-gallery']" :key="photo.src" :ratio="1" class="gallery-picture">
                <img :src="photo.src" :alt="photo.alt" />
              </SAspectRatio>
            </SGrid>
          </div>
        </div>
        <SStack v-else direction="vertical" :gap="40">
          <SStack direction="vertical" :gap="24" align="center">
            <SStack direction="vertical" :gap="12" align="center">
              <SHeading :level="1" type="display-2" align="center" text-wrap="balance">Little joys, everywhere you go</SHeading>
              <SText type="body" color="secondary" align="center" text-wrap="balance">Sometimes all it takes is one small thing to turn your whole day around.</SText>
            </SStack>
            <SStack direction="horizontal" :gap="12" wrap>
              <SButton label="Get started" variant="primary" href="#"><template #end><SIcon name="template:20-solid:arrow-right" size="sm" mirror /></template></SButton>
              <SButton label="Learn more" variant="secondary" href="#" />
            </SStack>
          </SStack>
          <SGrid v-if="kind === 'gallery-hero'" :min-column-width="200" :gap="16">
            <SAspectRatio v-for="photo in galleries['gallery-hero']" :key="photo.src" :ratio="4 / 5" class="gallery-picture gallery-picture--container">
              <img :src="photo.src" :alt="photo.alt" />
            </SAspectRatio>
          </SGrid>
          <SAspectRatio v-else :ratio="16 / 9" class="gallery-picture gallery-picture--wide">
            <img src="/astryx-assets/light-scene-horizontal-1.png" alt="A bright, colorful lifestyle scene" />
          </SAspectRatio>
        </SStack>
      </SLayoutContent>
    </template>
  </SLayout>
</template>

<style scoped>
.gallery-picture { position: relative; border-radius: var(--sy-astryx-radius-element); overflow: clip; }
.gallery-picture--container { border-radius: var(--sy-astryx-radius-container); }
.gallery-picture--wide { max-width: 1200px; margin-inline: auto; border-radius: var(--sy-astryx-radius-page); }
.gallery-picture img { width: 100%; height: 100%; object-fit: cover; display: block; }
.gallery-intro { margin: 0 auto 16px; }
.classic-gallery :deep(.sy-tabs__list) { justify-content: center; }
.gallery-results { margin-block-start: 32px; }
.mixed-gallery { container: astryx-mixed-gallery / inline-size; }
.mixed-gallery__grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.mixed-gallery__hero { grid-column: span 2; }
.side-gallery { container: astryx-side-gallery / inline-size; }
.side-gallery__content { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: center; gap: 32px; }
@container astryx-mixed-gallery (max-width: 720px) {
  .mixed-gallery__grid { grid-template-columns: minmax(0, 1fr); }
  .mixed-gallery__hero { grid-column: auto; aspect-ratio: 3 / 2 !important; }
}
@container astryx-side-gallery (max-width: 752px) {
  .side-gallery__content { grid-template-columns: minmax(0, 1fr); }
}
</style>
