<script setup lang="ts">
import {computed} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Card} from '@syntrofic/core/Card';
import {MoreMenu} from '@syntrofic/core/MoreMenu';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import {COLUMNS, PRIORITY_META} from './data';
import type {ColumnId, WorkItem} from './data';

const props = defineProps<{item: WorkItem; preview?: boolean}>();
const emit = defineEmits<{move: [column: ColumnId]}>();
const showToast = useToast();
const priority = computed(() => PRIORITY_META[props.item.priority]);
const actions = computed(() => [
  {label: 'Open', onClick: () => showToast({body: `Demo: ${props.item.ref} would open here`, uniqueID: 'open-' + props.item.ref})},
  {label: 'Assign to me', onClick: () => showToast({body: `Demo: ${props.item.ref} would be assigned to you here`, uniqueID: 'assign-' + props.item.id})},
  {type: 'divider' as const},
  ...COLUMNS.filter(column => column.id !== props.item.column).map(column => ({
    label: 'Move to ' + column.title,
    onClick: () => emit('move', column.id),
  })),
]);
</script>

<template>
  <Card :padding="3">
    <VStack :gap="2">
      <HStack h-align="between" v-align="start">
        <HStack :gap="1" v-align="center" wrap="wrap">
          <Badge :label="item.ref" variant="neutral" />
          <Badge :label="priority.label" :variant="priority.variant" />
        </HStack>
        <MoreMenu v-if="!preview" label="Work item actions" size="sm" :items="actions" />
      </HStack>
      <VStack :gap="1">
        <Heading :level="4" :accessibility-level="3">{{ item.title }}</Heading>
        <Text type="supporting" color="secondary" :max-lines="2">{{ item.description }}</Text>
      </VStack>
      <Text type="supporting" color="secondary">Edited {{ item.lastEdited }} · Due {{ item.dueDate }}</Text>
    </VStack>
  </Card>
</template>
