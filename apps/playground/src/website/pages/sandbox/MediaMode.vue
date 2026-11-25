<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, onMounted, onUnmounted, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {MediaTheme} from '@syntrofic/core/theme';
import {ALGO_INFO, BUTTON_REGION, IMAGE_SWATCHES, SOLID_COLORS, evaluateMedia, type Algorithm} from './mediaModeData';

type RGB = [number, number, number];
const algo = ref<Algorithm>('apca');
const imageSamples = ref<Record<string, RGB | null>>({});
const controller = new AbortController();
const algorithms = Object.keys(ALGO_INFO) as Algorithm[];
const swatches = computed(() => [
  ...SOLID_COLORS.map(({name, rgb}) => ({
    label: name, color: `rgb(${rgb.join(',')})`, src: '', result: evaluateMedia(algo.value, ...rgb), failed: false,
  })),
  ...IMAGE_SWATCHES.map(({label, src}) => {
    const rgb = imageSamples.value[src];
    return {label, src, color: undefined, result: rgb ? evaluateMedia(algo.value, ...rgb) : null, failed: rgb === null};
  }),
]);

async function sample(src: string): Promise<void> {
  try {
    const response = await fetch(src, {mode: 'cors', signal: controller.signal});
    if (!response.ok) throw new Error('Unable to fetch image');
    const bitmap = await createImageBitmap(await response.blob());
    try {
      if (controller.signal.aborted) return;
      const size = 10;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas unavailable');
      context.drawImage(bitmap, Math.round(BUTTON_REGION.x * bitmap.width), Math.round(BUTTON_REGION.y * bitmap.height),
        Math.round(BUTTON_REGION.width * bitmap.width), Math.round(BUTTON_REGION.height * bitmap.height), 0, 0, size, size);
      const data = context.getImageData(0, 0, size, size).data;
      let r = 0;
      let g = 0;
      let b = 0;
      for (let i = 0; i < data.length; i += 4) {
        r += data[i] ?? 0;
        g += data[i + 1] ?? 0;
        b += data[i + 2] ?? 0;
      }
      imageSamples.value[src] = [r / (size * size), g / (size * size), b / (size * size)];
    } finally {
      bitmap.close();
    }
  } catch {
    if (!controller.signal.aborted) imageSamples.value[src] = null;
  }
}

onMounted(() => { for (const {src} of IMAGE_SWATCHES) void sample(src); });
onUnmounted(() => controller.abort());
</script>

<template>
  <VStack :gap="6" class="sandbox-media-mode">
    <div>
      <Heading :level="2">Media Mode Comparison</Heading>
      <Text type="body" color="secondary">
        Compare luminance algorithms for detecting dark vs light surfaces.
        Used by useImageMode + MediaTheme to adapt overlaid controls.
      </Text>
    </div>
    <HStack :gap="2" wrap="wrap">
      <Button v-for="id in algorithms" :key="id" :label="ALGO_INFO[id].label" :variant="algo === id ? 'primary' : 'secondary'"
        size="sm" :aria-pressed="algo === id" :on-click="() => { algo = id; }" />
    </HStack>
    <Text type="supporting" color="secondary">{{ ALGO_INFO[algo].description }}</Text>
    <template v-for="kind in ['Solid Colors', 'Real Images']" :key="kind">
      <Divider />
      <Heading :level="4">{{ kind }}</Heading>
      <Text v-if="kind === 'Real Images'" type="supporting" color="secondary">
        Samples the upper-right corner where a remove button would sit. Switch algorithms above to compare the same samples.
      </Text>
      <div class="sandbox-media-mode__grid">
        <div v-for="swatch in swatches.filter(item => Boolean(item.src) === (kind === 'Real Images'))" :key="swatch.label"
          class="sandbox-media-mode__swatch">
          <MediaTheme :mode="swatch.result?.mode ?? 'off'">
            <div class="sandbox-media-mode__box" :style="{backgroundColor: swatch.color}">
              <img v-if="swatch.src" :src="swatch.src" :alt="swatch.label" />
              <div class="sandbox-media-mode__button">
                <Button label="Remove" variant="secondary" size="sm" is-icon-only :style="{height: 20, minWidth: 20}">
                  <template #icon><Icon icon="close" size="xsm" /></template>
                </Button>
              </div>
            </div>
          </MediaTheme>
          <div class="sandbox-media-mode__name">{{ swatch.label }}</div>
          <div class="sandbox-media-mode__value" :data-mode="swatch.result?.mode">
            {{ swatch.result ? `${swatch.result.value.toFixed(3)} → ${swatch.result.mode}`
              : swatch.failed ? 'Sample unavailable' : 'detecting…' }}
          </div>
        </div>
      </div>
    </template>
  </VStack>
</template>

<style scoped>
.sandbox-media-mode { max-inline-size: 800px; }
.sandbox-media-mode__grid { display: flex; flex-wrap: wrap; gap: var(--spacing-3); }
.sandbox-media-mode__swatch { width: 72px; text-align: center; }
.sandbox-media-mode__box { position: relative; width: 64px; height: 64px; margin-inline: auto; overflow: hidden; border-radius: 8px; box-shadow: 0 1px 2px rgb(0 0 0 / 10%); }
.sandbox-media-mode__box img { display: block; width: 100%; height: 100%; object-fit: cover; }
.sandbox-media-mode__button { position: absolute; inset-block-start: 4px; inset-inline-end: 4px; }
.sandbox-media-mode__name { margin-block-start: var(--spacing-1); color: var(--color-text-secondary); font-size: 10px; font-weight: 600; }
.sandbox-media-mode__value { color: var(--color-text-secondary); font-size: 9px; }
.sandbox-media-mode__value[data-mode='dark'] { color: #c44; }
.sandbox-media-mode__value[data-mode='light'] { color: #48a; }
</style>
