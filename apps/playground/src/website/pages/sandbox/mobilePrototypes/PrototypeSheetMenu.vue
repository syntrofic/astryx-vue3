<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox 0.7.17 (MIT).
import type {VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Divider} from '@syntrofic/core/Divider';
import {Item} from '@syntrofic/core/Item';
import {Text} from '@syntrofic/core/Text';
import PrototypeSheet from './PrototypeSheet.vue';

type Action = {label: string; icon?: VNodeChild; variant?: 'default' | 'destructive'; onClick?: () => void};
withDefaults(defineProps<{
  open: boolean; title?: string; description?: string; actions: readonly Action[]; cancelLabel?: string;
}>(), {cancelLabel: 'Cancel'});
const emit = defineEmits<{close: []}>();
function run(action: Action) {
  action.onClick?.();
  emit('close');
}
const ActionIcon = (props: {node: VNodeChild}) => props.node;
</script>

<template>
  <PrototypeSheet :open="open" :title="title" @close="emit('close')">
    <div v-if="description != null" class="prototype-sheet-menu__description">
      <Text type="supporting">{{ description }}</Text>
    </div>
    <div class="prototype-sheet-menu__actions">
      <template v-for="(action, index) in actions" :key="action.label">
        <Item :label="action.label" density="spacious" :on-click="() => run(action)">
          <template v-if="action.icon != null" #startContent>
            <span :class="{'prototype-sheet-menu__destructive': action.variant === 'destructive'}"><ActionIcon :node="action.icon" /></span>
          </template>
          <template v-if="action.variant === 'destructive'" #label>
            <span class="prototype-sheet-menu__destructive">{{ action.label }}</span>
          </template>
        </Item>
        <Divider v-if="index < actions.length - 1" />
      </template>
    </div>
    <template #footer>
      <Button :label="cancelLabel" variant="secondary" class="prototype-sheet-menu__cancel" :on-click="() => emit('close')" />
    </template>
  </PrototypeSheet>
</template>

<style scoped>
.prototype-sheet-menu__description { padding-bottom: 4px; }
.prototype-sheet-menu__actions { display: flex; flex-direction: column; margin-inline: calc(-1 * var(--spacing-3)); }
.prototype-sheet-menu__destructive { color: var(--color-text-error); display: inline-flex; }
.prototype-sheet-menu__cancel { width: 100%; }
</style>
