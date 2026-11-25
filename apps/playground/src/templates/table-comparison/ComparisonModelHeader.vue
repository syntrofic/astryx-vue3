<script setup lang="ts">
import {computed, ref} from 'vue';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, StackItem} from '@syntrofic/core/Stack';
import {settingsIcons} from '../shared/settingsIcons';
import {MODELS} from './comparisonData';

const props = defineProps<{index: number; modelId: string; taken: string[]; canRemove: boolean}>();
const emit = defineEmits<{(e: 'change', modelId: string | null): void}>();
const hovered = ref(false);
const focused = ref(false);
const icons = {
  Northwind: settingsIcons.DesktopIcon, 'Calder Labs': settingsIcons.SparklesIcon,
  Halcyon: settingsIcons.SignalIcon, 'Sable AI': settingsIcons.PackageIcon,
};
const options = computed(() => MODELS.map(model => ({
  value: model.id, label: model.name, description: model.provider,
  icon: icons[model.provider as keyof typeof icons],
  disabled: model.id !== props.modelId && props.taken.includes(model.id),
})));
function change(next: string | null): void { emit('change', next); }
function leave(event: FocusEvent): void {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) focused.value = false;
}
</script>
<template>
  <HStack v-align="center" width="100%" @mouseenter="hovered = true" @mouseleave="hovered = false"
    @focusin="focused = true" @focusout="leave">
    <StackItem size="fill">
      <Selector :label="`Model ${index + 1}`" is-label-hidden size="lg"
        :options="options" :value="modelId" :has-clear="canRemove && (hovered || focused)"
        @change="change" />
    </StackItem>
  </HStack>
</template>
