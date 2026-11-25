<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {Link} from '@syntrofic/core/Link';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import ScrollEdgeRefresh from './ScrollEdgeRefresh.vue';
import ScrollEdgeStack from './ScrollEdgeStack.vue';

const props = defineProps<{caseId?: string}>();
const hints = {
  done: 'Tap "Done", letting the finger drift a little to the right: the screen goes back to Settings.',
  strip: 'With the strip at its start, drag slowly to the right on it: the strip stays put and the screen follows the finger.',
  refresh: 'With the rows at the top, tap a row, letting the finger drift a little down: the tap shows above. Pull down slowly to refresh.',
};
const scene = computed(() => props.caseId === 'strip' || props.caseId === 'refresh' ? props.caseId : 'done');
</script>

<template>
  <VStack :gap="4" :padding="4">
    <VStack :gap="1">
      <Heading :level="1">Scroll edge taps</Heading>
      <Text color="secondary">{{ hints[scene] }}</Text>
      <HStack :gap="3">
        <Link v-for="name in Object.keys(hints)" :key="name" :href="`#/sandbox/pages/scroll-edge-taps?case=${name}`"
          :aria-current="name === scene ? 'page' : undefined">{{ name }}</Link>
      </HStack>
    </VStack>
    <ScrollEdgeRefresh v-if="scene === 'refresh'" />
    <ScrollEdgeStack v-else :key="scene" :edge-case="scene" />
    <VStack :gap="2">
      <Text v-for="index in 30" :key="index" color="secondary">Row {{ index }}</Text>
    </VStack>
  </VStack>
</template>
