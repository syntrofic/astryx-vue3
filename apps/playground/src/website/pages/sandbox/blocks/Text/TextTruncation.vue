<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Text} from '@syntrofic/core/Text';

const LONG_TEXT =
  'The design system provides a consistent set of typography tokens, spacing scales, and color palettes that ensure every surface in the product feels cohesive regardless of which team built it.';
const LINES = [
  {maxLines: 1, label: '1 line'},
  {maxLines: 2, label: '2 lines'},
  {maxLines: 3, label: '3 lines'},
];
</script>

<template>
  <div :style="{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '300px', }">
    <div v-for="{maxLines, label} in LINES" :key="maxLines">
      <Text type="supporting" color="secondary" display="block">
        {{ label }}
      </Text>
      <div :style="{border: '1px solid var(--color-border)', padding: '8px'}">
        <Text type="body" :max-lines="maxLines">
          {{ LONG_TEXT }}
        </Text>
      </div>
    </div>
  </div>
</template>
