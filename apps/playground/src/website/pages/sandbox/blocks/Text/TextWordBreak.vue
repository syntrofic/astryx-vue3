<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Text} from '@syntrofic/core/Text';
</script>

<template>
  <div :style="{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '400px', }">
    <div>
      <Text type="label" display="block">
        Break-word (default for multi-line)
      </Text>
      <div :style="{ width: '200px', border: '1px solid var(--color-border)', padding: '8px', }">
        <Text type="body" :max-lines="2" word-break="break-word">
          This is a verylongunbreakableword for a break-word example
        </Text>
      </div>
    </div>
    <div>
      <Text type="label" display="block">
        Break-all (default for single-line)
      </Text>
      <div :style="{ width: '200px', border: '1px solid var(--color-border)', padding: '8px', }">
        <Text type="body" :max-lines="2" word-break="break-all">
          Breaks anywhere: abcdefghijklmnopqrstuvwxyz0123456789
        </Text>
      </div>
    </div>
  </div>
</template>
