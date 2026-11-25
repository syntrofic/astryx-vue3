<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, ref, shallowRef} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {useAnimatedLayout} from '@syntrofic/core/composables';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {TreeList, type TreeListItemData} from '@syntrofic/core/TreeList';

const containerRef = shallowRef<HTMLElement | null>(null);
const animatedLayout = useAnimatedLayout({containerRef});
const expanded = ref(false);
const items = computed<TreeListItemData[]>(() =>
  Array.from({length: 50}, (_, folder) => ({
    id: `folder-${folder}`,
    label: `Folder ${folder + 1}`,
    isExpanded: expanded.value,
    children: Array.from({length: 9}, (_, file) => ({
      id: `folder-${folder}-file-${file}`,
      label: `file-${folder + 1}-${file + 1}.tsx`,
      description: file % 3 === 0 ? 'Modified' : undefined,
    })),
  })),
);
</script>

<template>
  <VStack :gap="3">
    <HStack :gap="2">
      <Button :label="expanded ? 'Collapse all' : 'Expand all'" variant="secondary" :on-click="() => { expanded = !expanded; }" />
    </HStack>
    <div ref="containerRef">
      <TreeList :items="items" :animated-layout="animatedLayout" class="perf-tree-frame">
        <template #header><Text weight="semibold">Repository</Text></template>
      </TreeList>
    </div>
  </VStack>
</template>

<style scoped>
.perf-tree-frame { max-inline-size: 480px; }
</style>
