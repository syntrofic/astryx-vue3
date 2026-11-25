<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {onBeforeUnmount, ref} from 'vue';
import {Button, Card, Text, VStack, useStreamingText} from '@syntrofic/core';

const chunks = [
  'Astryx hooks keep behavior reusable ',
  'while components keep visuals consistent. ',
  'Streaming text arrives in bursts; ',
  'the hook smooths it into a steady reveal.',
];
const target = ref('');
const isStreaming = ref(false);
const displayedText = useStreamingText(target, isStreaming, {speed: 'fast'});
let timer: ReturnType<typeof setTimeout> | undefined;

function regenerate(): void {
  clearTimeout(timer);
  target.value = '';
  isStreaming.value = true;
  let index = 0;
  function tick(): void {
    target.value += chunks[index++];
    if (index < chunks.length) timer = setTimeout(tick, 350);
    else {
      timer = undefined;
      isStreaming.value = false;
    }
  }
  timer = setTimeout(tick, 350);
}
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <Card :width="420" max-width="100%" :padding="4">
    <VStack :gap="3">
      <Text type="body" weight="bold">Assistant response</Text>
      <Text type="body">{{ displayedText }}</Text>
      <Button :label="isStreaming ? 'Streaming…' : 'Regenerate'" variant="secondary" size="sm" @click="regenerate" />
    </VStack>
  </Card>
</template>
