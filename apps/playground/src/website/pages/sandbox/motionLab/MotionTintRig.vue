<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import styles from './MotionLab.module.css';

defineProps<{mode: 'before' | 'after' | 'none'}>();
const rows = [
  ['Quarterly report', 'Draft', '2 min ago'],
  ['Design review', 'Scheduled', '1 h ago'],
  ['Launch checklist', 'In progress', '3 h ago'],
  ['Onboarding flow', 'Shipped', 'Yesterday'],
  ['Pricing page', 'Draft', 'Yesterday'],
  ['Support macros', 'In review', '2 days ago'],
  ['Search ranking', 'Blocked', '3 days ago'],
  ['Release notes', 'Shipped', 'Last week'],
] as const;
const notes = {
  before: 'Hardcoded 150ms with the CSS default curve. A literal: no token, rail switch or device setting reaches it, so it fades the same everywhere.',
  after: 'The state token with --ease-state. When the device asks for reduced motion, the tint changes at once on every rail setting (design:reduced-motion DR3): the colour still says which row is under the pointer.',
  none: "No transition at all: the tint is immediate, whatever the rail or the device's reduced-motion setting. Sweep the pointer down the table and compare it with the fades.",
};
</script>

<template>
  <VStack :gap="1" style="width: 100%">
    <table :class="styles.tintTable">
      <tbody>
        <tr v-for="[name, status, updated] in rows" :key="name"
          :class="[styles.tintRow, mode === 'none' ? styles.tintRowNone : mode === 'after' ? styles.tintRowToken : null]">
          <td><Text type="supporting">{{ name }}</Text></td>
          <td><Text type="supporting" color="secondary">{{ status }}</Text></td>
          <td><Text type="supporting" color="secondary">{{ updated }}</Text></td>
        </tr>
      </tbody>
    </table>
    <Text type="supporting" color="secondary">{{ notes[mode] }}</Text>
  </VStack>
</template>
