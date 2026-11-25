<script setup lang="ts">
// Adapted from Astryx Sandbox 0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {IconButton} from '@syntrofic/core/IconButton';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import type {EditableFamily} from './editableFamilies';

const family = defineModel<EditableFamily>({required: true});
const props = defineProps<{stops: number[]}>();
const emit = defineEmits<{remove: []}>();
const kinds = [{value: 'chromatic', label: 'Color'}, {value: 'neutral', label: 'Neutral'}];
const policies = [{value: 'exact', label: 'Exact'}, {value: 'bounded', label: 'Bounded'}, {value: 'preferred', label: 'Preferred'}];
const modes = [{value: 'light', label: 'Light'}, {value: 'dark', label: 'Dark'}];
let nextAnchorId = family.value.anchors.length + 1;

function addAnchor(): void {
  const occupied = new Set(family.value.anchors.filter(anchor => anchor.mode === 'light').map(anchor => anchor.stop));
  const next = [...props.stops].sort((a, b) => Math.abs(a - 50) - Math.abs(b - 50)).find(stop => !occupied.has(stop));
  family.value.anchors.push({id: nextAnchorId++, mode: 'light', stop: next ?? props.stops[0] ?? 0,
    color: family.value.seed, policy: 'preferred', maxDeltaE: 2});
}
</script>

<template>
  <VStack :gap="2" class="palette-family">
    <HStack :gap="2" v-align="center">
      <div class="palette-family__input">
        <TextInput :label="`${family.name} family name`" is-label-hidden size="sm" v-model:value="family.name" />
      </div>
      <IconButton :label="`Remove ${family.name}`" variant="ghost" size="sm" :icon="null" :on-click="() => emit('remove')">
        <template #icon><span aria-hidden="true">×</span></template>
      </IconButton>
    </HStack>
    <HStack :gap="2" v-align="center">
      <input :aria-label="`${family.name} seed color`" type="color" :value="family.seed" class="palette-family__swatch"
        @change="event => { family.seed = (event.target as HTMLInputElement).value; }" />
      <div class="palette-family__input">
        <TextInput :label="`${family.name} seed`" is-label-hidden size="sm" v-model:value="family.seed" />
      </div>
      <Selector :label="`${family.name} kind`" is-label-hidden size="sm" :value="family.kind ?? 'chromatic'" :options="kinds"
        @change="value => { if (value === 'chromatic' || value === 'neutral') family.kind = value; }" />
    </HStack>
    <HStack :gap="2" v-align="center" h-align="between">
      <Text type="supporting" color="secondary">Anchors ({{ family.anchors.length }})</Text>
      <IconButton :label="`Add ${family.name} anchor`" variant="ghost" size="sm" :icon="null" :on-click="addAnchor">
        <template #icon><span aria-hidden="true">+</span></template>
      </IconButton>
    </HStack>
    <VStack v-for="(anchor, index) in family.anchors" :key="anchor.id" :gap="2" class="palette-family__anchor">
      <HStack :gap="2" v-align="center">
        <Selector label="Anchor policy" size="sm" :value="anchor.policy" :options="policies"
          @change="value => { if (value === 'exact' || value === 'bounded' || value === 'preferred') anchor.policy = value; }" />
        <IconButton :label="`Remove ${family.name} anchor ${index + 1}`" variant="ghost" size="sm" :icon="null"
          :on-click="() => family.anchors.splice(index, 1)">
          <template #icon><span aria-hidden="true">×</span></template>
        </IconButton>
      </HStack>
      <HStack :gap="2" v-align="center">
        <TextInput label="Anchor color" size="sm" v-model:value="anchor.color" />
        <NumberInput label="Stop" size="sm" :min="0" :max="100" :step="5" :value="anchor.stop"
          :on-change="value => { if (value !== null) anchor.stop = value; }" />
      </HStack>
      <HStack :gap="2" v-align="center">
        <Selector label="Anchor mode" size="sm" :value="anchor.mode" :options="modes"
          @change="value => { if (value === 'light' || value === 'dark') anchor.mode = value; }" />
        <NumberInput v-if="anchor.policy === 'bounded'" label="Max ΔE" size="sm" :min="0" :max="20" :step="0.5"
          :value="anchor.maxDeltaE" :on-change="value => { if (value !== null) anchor.maxDeltaE = Math.max(0, value); }" />
      </HStack>
    </VStack>
  </VStack>
</template>

<style scoped>
.palette-family { border-block-start: 1px solid var(--color-border, #ddd); padding-block-start: 12px; }
.palette-family__input { flex: 1; min-inline-size: 0; }
.palette-family__swatch { inline-size: 34px; block-size: 34px; border: 0; padding: 0; }
.palette-family__anchor { padding: 10px; border-radius: 8px; background: var(--color-background-secondary, #f4f4f4); }
</style>
