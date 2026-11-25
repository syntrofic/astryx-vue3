<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Dialog, DialogHeader} from '@syntrofic/core/Dialog';
import {DropdownMenu} from '@syntrofic/core/DropdownMenu';
import {Markdown} from '@syntrofic/core/Markdown';
import {Popover} from '@syntrofic/core/Popover';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {generateMarkdownFixture} from './markdownPerfFixture';

defineProps<{scene: 'markdown' | 'overlay-churn-settled' | 'tooltip-buttons'}>();
const sections = ref(120);
const source = computed(() => generateMarkdownFixture(sections.value));
const dialog = ref(false);
const menu = [{label: 'Rename'}, {label: 'Duplicate'}, {label: 'Archive'}];
const round = ref(0);
</script>

<template>
  <VStack v-if="scene === 'markdown'" :gap="3">
    <HStack :gap="2">
      <Button label="Append section" variant="secondary" :on-click="() => { sections++; }" />
    </HStack>
    <Markdown :children="source" />
  </VStack>
  <HStack v-else-if="scene === 'overlay-churn-settled'" :gap="3">
    <Popover>
      <Button label="Open popover" variant="secondary" />
      <template #content><Text>Popover content</Text></template>
    </Popover>
    <DropdownMenu :button="{label: 'Open menu'}" :items="menu" />
    <Button label="Open dialog" variant="secondary" :on-click="() => { dialog = true; }" />
    <Dialog :is-open="dialog" :on-open-change="open => { dialog = open; }">
      <DialogHeader title="Perf dialog" :on-open-change="open => { dialog = open; }" />
      <Text>Dialog content</Text>
    </Dialog>
  </HStack>
  <VStack v-else :gap="3">
    <Button label="Re-render buttons" variant="secondary" :on-click="() => { round++; }" />
    <HStack :gap="1" wrap="wrap">
      <Button v-for="index in 500" :key="index" :label="`Item ${index}.${round}`" size="sm" variant="ghost"
        :tooltip="`Item ${index} details`" />
    </HStack>
  </VStack>
</template>
