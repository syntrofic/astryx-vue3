<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Text} from '@syntrofic/core/Text';
</script>

<template>
  <div :style="{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '400px', }">
    <div>
      <Text type="label" display="block">
        Wrap (default)
      </Text>
      <div :style="{ border: '1px solid var(--color-border)', padding: '8px', width: '200px', }">
        <Text type="body" text-wrap="wrap">
          This text wraps normally at word boundaries when it reaches the edge.
        </Text>
      </div>
    </div>
    <div>
      <Text type="label" display="block">
        Nowrap
      </Text>
      <div
        :style="{ border: '1px solid var(--color-border)', padding: '8px', width: '200px', overflow: 'hidden', }">
        <Text type="body" text-wrap="nowrap">
          This text does not wrap and will overflow its container.
        </Text>
      </div>
    </div>
    <div>
      <Text type="label" display="block">
        Balance
      </Text>
      <div :style="{ border: '1px solid var(--color-border)', padding: '8px', width: '200px', }">
        <Text type="body" text-wrap="balance">
          This text is balanced for better visual appearance across lines.
        </Text>
      </div>
    </div>
    <div>
      <Text type="label" display="block">
        Pretty
      </Text>
      <div :style="{ border: '1px solid var(--color-border)', padding: '8px', width: '200px', }">
        <Text type="body" text-wrap="pretty">
          This text uses pretty wrap to avoid orphans at the end of paragraphs.
        </Text>
      </div>
    </div>
  </div>
</template>
