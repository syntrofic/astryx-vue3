<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {h, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {HStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {NavigationScreen, NavigationStack} from '@syntrofic/lab';
import ScrollEdgeStackRows from './ScrollEdgeStackRows.vue';

const props = defineProps<{edgeCase: 'done' | 'strip'}>();
const initialPath = () => props.edgeCase === 'strip' ? ['General'] : ['General', 'About'];
const path = ref(initialPath());

const tiles = ['Wi-Fi', 'Bluetooth', 'Cellular', 'Hotspot', 'Battery', 'Focus', 'Screen Time', 'Sounds'];
const root = h(NavigationScreen, {title: 'Settings'}, {default: () => h(ScrollEdgeStackRows, {title: 'Settings'})});
const keyFor = (entry: string) => entry;

function renderScreen(entry: string) {
  return h(NavigationScreen, {title: entry}, {default: () => props.edgeCase === 'strip'
    ? h(HStack, {gap: 3, padding: 4, isScrollable: true}, {default: () => tiles.map(tile =>
      h(Card, {key: tile, width: 140, height: 96, padding: 2, xstyle: {flexShrink: 0}},
        {default: () => h(Text, null, {default: () => tile})}),
    )})
    : h(ScrollEdgeStackRows, {title: entry}),
  });
}

function updatePath(next: string[]) {
  path.value = next;
}
</script>

<template>
  <Card height="60dvh" :padding="0">
    <NavigationStack label="Settings" :root="root" :path="path" :on-path-change="updatePath"
      :get-key="keyFor" :render-screen="renderScreen" />
  </Card>
  <Button label="Reset" :on-click="() => updatePath(initialPath())" />
</template>
