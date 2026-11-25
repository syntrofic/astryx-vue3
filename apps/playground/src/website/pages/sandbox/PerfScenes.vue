<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, onBeforeUnmount, onMounted, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Link} from '@syntrofic/core/Link';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import PerfCommentsScene from './PerfCommentsScene.vue';
import PerfSceneInteractions from './PerfSceneInteractions.vue';
import PerfTableScene from './PerfTableScene.vue';
import PerfTreeScene from './PerfTreeScene.vue';
import {PERF_SCENE_LABELS, PERF_SCENES, parsePerfScene} from './perfSceneIds';

const props = defineProps<{sceneId?: string}>();
const scene = computed(() => parsePerfScene(props.sceneId ?? null));
const mounted = ref(false);
const route = '#/sandbox/pages/perf-scenes';
const dedicated = {
  'comments-panel': PerfCommentsScene,
  table: PerfTableScene,
  'tree-list': PerfTreeScene,
} as const;
const views = {
  ...dedicated, markdown: PerfSceneInteractions,
  'overlay-churn-settled': PerfSceneInteractions, 'tooltip-buttons': PerfSceneInteractions,
} as const;
const currentView = computed(() => views[scene.value]);
const sceneProps = computed(() => scene.value in dedicated ? {} : {scene: scene.value});

function markReady(): void {
  document.documentElement.dataset.perfScene = 'ready';
}
function clearReady(): void {
  delete document.documentElement.dataset.perfScene;
}
onMounted(() => {
  document.documentElement.dataset.perfPage = 'interactive';
});
onBeforeUnmount(() => {
  clearReady();
  delete document.documentElement.dataset.perfPage;
});
</script>

<template>
  <VStack :gap="4" :padding="4">
    <VStack :gap="1">
      <Heading :level="1">Perf scenes</Heading>
      <Text color="secondary">{{ PERF_SCENE_LABELS[scene] }}</Text>
      <HStack :gap="3" wrap="wrap">
        <Link v-for="id in PERF_SCENES" :key="id" :href="`${route}?scene=${id}`">{{ id }}</Link>
      </HStack>
    </VStack>
    <HStack :gap="2">
      <Button label="Mount scene" variant="primary" :is-disabled="mounted" :on-click="() => { mounted = true; }" />
      <Button label="Unmount scene" variant="secondary" :is-disabled="!mounted" :on-click="() => { mounted = false; }" />
    </HStack>
    <component :is="currentView" v-if="mounted" :key="scene" v-bind="sceneProps"
      @vue:mounted="markReady" @vue:before-unmount="clearReady" />
  </VStack>
</template>
