<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox v0.7.17 (MIT).
import {ref} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Switch} from '@syntrofic/core/Switch';
import {Heading, Text} from '@syntrofic/core/Text';

const barHeights = [28, 40, 22, 48, 34, 18, 44, 30];
const people = ['Ruby C', 'Cindy Z', 'Alex M', 'Sam K', '+3'];
const lightMode = ref(true);
const animations = ref(true);
const compact = ref(false);
</script>

<template>
  <div class="showcase-components">
    <div class="showcase-components__grid">
      <div class="showcase-components__card showcase-components__hero">
        <VStack :gap="4">
          <Heading :level="2">Build with Astryx</Heading>
          <Text type="body" color="secondary">Open source components for the web and beyond</Text>
        </VStack>
        <HStack :gap="2">
          <Button label="Get started" variant="primary" size="md" />
          <Button label="Read docs" variant="secondary" size="md" />
        </HStack>
      </div>
      <div class="showcase-components__card">
        <VStack :gap="4">
          <Text type="body" weight="bold">Settings</Text>
          <Switch v-model:value="lightMode" label="Light mode" />
          <Switch v-model:value="animations" label="Animations" />
          <Switch v-model:value="compact" label="Compact" />
        </VStack>
      </div>
      <div class="showcase-components__card">
        <VStack :gap="3">
          <Heading :level="3">Components</Heading>
          <div class="showcase-components__count">48</div>
          <Text type="supporting" color="secondary">+12 this quarter</Text>
          <HStack :gap="1" v-align="end">
            <div v-for="(height, index) in barHeights" :key="index" class="showcase-components__bar" :style="{height: `${height}px`}" />
          </HStack>
          <Text type="supporting" color="secondary">Coverage → 87%</Text>
          <Text type="supporting" color="secondary">Adoption → 92%</Text>
        </VStack>
      </div>
      <div class="showcase-components__card">
        <VStack :gap="3">
          <HStack :gap="2"><Badge label="v0.0.8 Released" variant="success" /></HStack>
          <HStack :gap="2"><Badge label="Open Source" variant="info" /></HStack>
          <HStack :gap="2"><Badge label="AI Ready" variant="warning" /></HStack>
        </VStack>
      </div>
      <div class="showcase-components__card">
        <VStack :gap="3">
          <HStack :gap="2"><Avatar v-for="name in people" :key="name" :name="name" /></HStack>
          <Text type="supporting" color="secondary">Astryx Core Team</Text>
        </VStack>
      </div>
    </div>
  </div>
</template>

<style scoped>
.showcase-components { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; overflow: hidden; background: #e8e0f0; }
.showcase-components__grid { display: grid; grid-template-columns: 300px 280px 340px; grid-template-rows: auto auto; gap: 18px; }
.showcase-components__card { padding: 24px; border-radius: 20px; background: #fff; box-shadow: 0 2px 20px rgb(0 0 0 / 6%); }
.showcase-components__hero { display: flex; flex-direction: column; justify-content: space-between; grid-row: span 2; padding: 28px; background: #f0eafc; }
.showcase-components__count { font-size: 48px; font-weight: 700; line-height: 1; color: #111; }
.showcase-components__bar { width: 20px; border-radius: 3px; background: #6366f1; }
</style>
