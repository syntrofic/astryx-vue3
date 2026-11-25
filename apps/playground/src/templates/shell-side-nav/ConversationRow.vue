<script setup lang="ts">
import {computed, ref} from 'vue';
import {useContainerReveal} from '@syntrofic/core/composables';
import {MoreMenu} from '@syntrofic/core/MoreMenu';
import {SideNavItem} from '@syntrofic/core/SideNav';
import {StatusDot, type StatusDotVariant} from '@syntrofic/core/StatusDot';

const props = defineProps<{label: string; status: StatusDotVariant; statusLabel: string; isSelected: boolean}>();
const emit = defineEmits<{
  select: [label: string];
  action: [verb: string, label: string];
  delete: [label: string];
}>();
const menuOpen = ref(false);
const {getContainerProps, getContentRevealProps} = useContainerReveal();
const items = computed(() => [
  {label: 'Pin', onClick: () => emit('action', 'pinned', props.label)},
  {label: 'Rename', onClick: () => emit('action', 'renamed', props.label)},
  {label: 'Archive', onClick: () => emit('action', 'archived', props.label)},
  {label: 'Delete', onClick: () => emit('delete', props.label)},
]);
</script>

<template>
  <div v-bind="getContainerProps({forceState: menuOpen ? 'active' : undefined})">
    <SideNavItem :label="label" :is-selected="isSelected" @click="emit('select', label)">
      <template #endContent><StatusDot :variant="status" :label="statusLabel" /></template>
      <template #actions>
        <span v-bind="getContentRevealProps()">
          <MoreMenu size="sm" label="Conversation options" :items="items" @open-change="menuOpen = $event" />
        </span>
      </template>
    </SideNavItem>
  </div>
</template>
