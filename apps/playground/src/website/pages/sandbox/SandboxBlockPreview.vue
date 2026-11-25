<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox v0.7.17 BlockDocContext (MIT).
import {computed} from 'vue';
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {Card} from '@syntrofic/core/Card';
import {Center} from '@syntrofic/core/Center';
import {VStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';

const props = defineProps<{isShowcase: boolean; aspectRatio: number; scale: number}>();
const ratioLabel = computed(() => {
  if (props.aspectRatio === 4 / 3) return '4/3';
  if (props.aspectRatio === 16 / 9) return '16/9';
  return String(Math.round(props.aspectRatio * 1000) / 1000);
});
</script>

<template>
  <Center v-if="isShowcase" width="100%" height="100vh">
    <Card variant="muted" class="sandbox-block__showcase">
      <Center width="100%" height="100%"><slot /></Center>
    </Card>
  </Center>
  <Center v-else class="sandbox-block">
    <VStack :gap="2" class="sandbox-block__column">
      <div class="sandbox-block__sample">
        <AspectRatio :ratio="aspectRatio">
          <Center width="100%" height="100%" :style="{transform: scale === 1 ? undefined : `scale(${scale})`}">
            <slot />
          </Center>
        </AspectRatio>
      </div>
      <VStack :gap="0" class="sandbox-block__caption">
        <Text type="supporting" color="secondary">aspect-ratio: {{ ratioLabel }} · scale: {{ scale }}</Text>
        <Text type="supporting" color="secondary" size="xsm">
          Tweak aspectRatio and scale in the .doc.mjs file so the component fits nicely in this box.
        </Text>
      </VStack>
    </VStack>
  </Center>
</template>

<style scoped>
.sandbox-block { flex: 1; overflow: auto; padding: 24px; }
.sandbox-block__showcase { width: 100%; max-width: 968px; height: 360px; }
.sandbox-block__column { width: 100%; max-width: 600px; }
.sandbox-block__sample { padding: 0; overflow: clip; border: 1px solid var(--color-border-emphasized); border-radius: var(--radius-container); }
.sandbox-block__caption { text-align: center; }
</style>
