<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {h} from 'vue';
import {AspectRatio, Button, Card, Text, VStack, useOverlay, useToast} from '@syntrofic/core';

const showToast = useToast();
const overlay = useOverlay({
  showOn: 'hover',
  position: 'bottom',
  align: 'center',
  content: () => h(Button, {
    label: 'Quick view',
    variant: 'secondary',
    size: 'sm',
    onClick: () => showToast({body: 'Demo: a quick view of the product would open here'}),
  }),
});

function bindCard(instance: unknown): void {
  const card = instance as {el?: HTMLElement | null} | null;
  overlay.containerRef(card?.el ?? null);
}

const OverlayContent = () => overlay.element.value;
</script>

<template>
  <Card
    :ref="bindCard"
    :width="280"
    :padding="0"
    :class="overlay.containerProps.className"
    :style="overlay.containerProps.style"
    @click="overlay.containerProps.onClick?.($event)"
    @mouseup="overlay.containerProps.onMouseup?.($event)"
  >
    <div style="position: relative">
      <a href="#ceramic-mug">
        <AspectRatio :ratio="1">
          <img
            src="/template-assets/light-product-1.png"
            alt="Ceramic mug"
            style="width: 100%; height: 100%; object-fit: cover"
          />
        </AspectRatio>
      </a>
      <OverlayContent />
    </div>
    <VStack :gap="1" :padding="3">
      <Text type="body" weight="bold">Ceramic mug</Text>
      <Text type="supporting" color="secondary">$24</Text>
    </VStack>
  </Card>
</template>
