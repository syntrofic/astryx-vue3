<template>
  <div v-if="variant === 'popover'" class="astryx-table__filter-trigger-slot">
    <Popover
      :is-open="isOpen"
      :label="label"
      placement="below"
      alignment="start"
      @open-change="setOpen">
      <button
        type="button"
        :aria-label="label"
        aria-haspopup="dialog"
        :class="[
          'astryx-table__filter-trigger',
          value == null && 'astryx-table__filter-trigger--inactive',
        ]">
        <Icon icon="funnel" size="xsm" :color="value == null ? 'secondary' : 'accent'" />
      </button>
      <template #content>
        <div class="astryx-table__filter-popover">
          <TableFilterControl
            v-if="operatorValue"
            :label="label"
            :operator="operatorValue"
            :value="draft"
            size="md"
            @change="draft = $event" />
          <div class="astryx-table__filter-actions">
            <Button :label="t('@astryx.table.filter.reset')" variant="ghost" size="sm" @click="commit(null)" />
            <span class="astryx-table__filter-spacer" />
            <Button :label="t('@astryx.table.filter.apply')" variant="primary" size="sm" @click="commit(draft)" />
          </div>
        </div>
      </template>
    </Popover>
  </div>
  <div v-else class="astryx-table__filter-inline">
    <TableFilterControl
      v-if="operatorValue"
      :label="label"
      :operator="operatorValue"
      :value="value"
      size="sm"
      has-clear
      @change="emit('commit', $event)" />
    <div
      v-else
      aria-hidden="true"
      :class="[
        'astryx-table__filter-placeholder',
        variant === 'inline-compact' && 'astryx-table__filter-placeholder--compact',
      ]" />
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, ref} from 'vue';
import {registerEnglishFallback, useComponentTranslator} from '../../../i18n';
import english from '../../../i18n/generated-english/Table/plugins/filtering/useTableFiltering.generated';
import {Button} from '../../Button';
import {Icon} from '../../Icon';
import {Popover} from '../../Popover';
import type {OperatorValue} from '../../PowerSearch/PowerSearch.types';
import type {TableFilterValue, TableFilterVariant} from '../Table.types';
import TableFilterControl from './TableFilterControl.vue';

registerEnglishFallback(english);

const props = defineProps<{
  variant: TableFilterVariant;
  operatorValue?: OperatorValue;
  readValue: () => TableFilterValue | null;
  header: string;
}>();
const emit = defineEmits<{commit: [value: TableFilterValue | null]}>();
const t = useComponentTranslator();

const label = computed(() => t('@astryx.tableFiltering.filterByColumn', {header: props.header}));
const value = computed(() => props.readValue());
const isOpen = ref(false);
const draft = ref<TableFilterValue | null>(null);

function setOpen(next: boolean) {
  if (next && !isOpen.value) draft.value = value.value;
  isOpen.value = next;
}

function commit(next: TableFilterValue | null) {
  emit('commit', next);
  isOpen.value = false;
}
</script>

<style>
@layer astryx-base {
  .astryx-table__filter-trigger-slot {
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }
  .astryx-table__filter-inline {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-1);
    margin-top: var(--spacing-1);
    min-width: 0;
  }
  .astryx-table__filter-trigger {
    background-color: transparent;
    border-width: 0;
    border-style: none;
    border-radius: var(--radius-element);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    flex-shrink: 0;
  }
  .astryx-table__filter-trigger--inactive {
    opacity: 0.35;
  }
  th:hover .astryx-table__filter-trigger--inactive,
  .astryx-table__filter-trigger--inactive:focus-visible {
    opacity: 1;
  }
  .astryx-table__filter-popover {
    width: 240px;
  }
  .astryx-table__filter-actions {
    display: flex;
    gap: var(--spacing-2);
    margin-top: var(--spacing-2);
  }
  .astryx-table__filter-spacer {
    flex: 1;
  }
  .astryx-table__filter-placeholder {
    height: 32px;
  }
  .astryx-table__filter-placeholder--compact {
    height: 28px;
  }
  @media (pointer: coarse) {
    .astryx-table__filter-trigger {
      min-width: 44px;
      min-height: 44px;
    }
  }
}
</style>
