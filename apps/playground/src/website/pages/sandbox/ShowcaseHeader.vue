<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox v0.7.17 (MIT).
import {Badge} from '@syntrofic/core/Badge';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Heading, Text} from '@syntrofic/core/Text';
</script>

<template>
  <div class="showcase-header">
    <div class="showcase-header__content">
      <div class="showcase-header__badges">
        <Badge label="Open Source" variant="info" />
        <Badge label="Astryx" variant="success" />
      </div>
      <div class="showcase-header__title">
        <Heading :level="1">Astryx</Heading>
        <div class="showcase-header__connector" />
        <Heading :level="1">Astryx</Heading>
      </div>
      <div class="showcase-header__subtitle">
        <Text type="large" color="secondary">A ground-up rebuild for modern React, AI tools, and beyond</Text>
      </div>
      <div class="showcase-header__status">
        <StatusDot variant="success" label="Available" is-pulsing />
        <Text type="body" color="secondary">Available now</Text>
      </div>
    </div>
  </div>
</template>

<style scoped>
.showcase-header { display: flex; width: 100%; height: 100vh; align-items: center; justify-content: center; padding: 64px; background: var(--color-background-body, #0a0a0a); }
.showcase-header__content { display: flex; flex-direction: column; align-items: center; gap: 32px; }
.showcase-header__title { display: flex; align-items: center; gap: 24px; }
.showcase-header__connector { width: 80px; height: 2px; background: var(--color-accent, #0066ff); opacity: 0.5; }
.showcase-header__badges { display: flex; gap: 12px; }
.showcase-header__subtitle { max-width: 500px; text-align: center; }
.showcase-header__status { display: flex; align-items: center; gap: 8px; }
</style>
