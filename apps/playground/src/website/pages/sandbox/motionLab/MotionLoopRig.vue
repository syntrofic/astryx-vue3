<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed} from 'vue';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import styles from './MotionLab.module.css';

const props = defineProps<{policy: 'today' | 'delete' | 'degrade'}>();
const stopped = computed(() => props.policy !== 'today');
const notes = {
  today: 'Today the loop slows to 3s rather than stopping. Slower vestibular motion is still vestibular motion, and it reads as a hung interface.',
  delete: 'Delete: every loop stops. What the published page instructs — and a spinner that does not spin says nothing at all unless it is replaced with a determinate state.',
  degrade: 'Degrade: loops stop and are replaced with a static determinate state. Opacity and colour feedback survive; movement does not.',
};
</script>

<template>
  <VStack :gap="2" style="width: 100%">
    <HStack :gap="4" v-align="center">
      <span :class="styles.spinner" aria-hidden="true" :style="{
        '--loop-duration': stopped ? '975ms' : '3s', animationPlayState: stopped ? 'paused' : 'running',
        animation: stopped ? 'none' : undefined,
      }" />
      <span :class="styles.pulseDot" aria-hidden="true" :style="{
        '--loop-duration': stopped ? '2s' : '3s', animation: stopped ? 'none' : undefined,
      }" />
      <span style="flex: 1; min-width: 90px">
        <span :class="styles.progressTrack" role="progressbar" aria-label="Working" :aria-valuenow="stopped ? 62 : undefined">
          <span :class="styles.progressFillTransform" :style="{
            '--loop-duration': stopped ? '1.4s' : '3s', animation: stopped ? 'none' : undefined,
            width: stopped ? '62%' : undefined,
          }" />
        </span>
      </span>
    </HStack>
    <Text type="supporting" color="secondary">{{ notes[policy] }}</Text>
  </VStack>
</template>
