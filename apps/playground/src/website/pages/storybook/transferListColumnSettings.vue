<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, shallowRef, ref} from 'vue';
import {Button, ComplexSelector, Divider, Heading, HStack, Icon, IconButton, Section, Selector, Table, Text, VStack,
  createReorderable, useTableColumnSettings, useTableColumnSettingsState} from '@syntrofic/core';
import {TransferList} from '@syntrofic/lab';
import {DEFAULT_PROJECT_COLUMNS, PROJECTS, PROJECT_COLUMNS, PROJECT_COLUMN_OPTIONS, PROJECT_TRANSFER_OPTIONS, SAVED_VIEWS,
  type ProjectColumnKey, type ProjectRow} from './transferListColumnSettingsData';
import {move} from './transferListStoryData';

const applied = shallowRef<readonly ProjectColumnKey[]>(DEFAULT_PROJECT_COLUMNS);
const draft = shallowRef<readonly ProjectColumnKey[]>(DEFAULT_PROJECT_COLUMNS);
const saved = shallowRef(SAVED_VIEWS);
const preset = ref('standard');
let nextNumber = 1;
const contentStyle = {width: 'min(760px, calc(100vw - 32px))', maxWidth: 'calc(100vw - 32px)',
  maxHeight: 'min(680px, calc(100vh - 32px))', padding: 0, overflow: 'hidden' as const};
const presetOptions = computed(() => [
  ...saved.value.map(({value, label}) => ({value, label})),
  {value: 'custom', label: 'Custom', disabled: true},
]);
const columnSettings = computed(() => ({
  columnSettings: useTableColumnSettings<ProjectRow, ProjectColumnKey>(useTableColumnSettingsState({
    columns: PROJECT_COLUMN_OPTIONS,
    activeColumnKeys: applied.value,
    onChangeActiveColumnKeys: (next: readonly ProjectColumnKey[]) => {applied.value = next;},
    defaultColumnKeys: DEFAULT_PROJECT_COLUMNS,
  }).columnSettingsConfig),
}));

function changeDraft(next: readonly ProjectColumnKey[]) {
  draft.value = next;
  preset.value = saved.value.find(({columns}) =>
    columns.length === next.length && columns.every((column, index) => column === next[index]))?.value ?? 'custom';
}
function openChanged(open: boolean) {
  if (open) changeDraft([...applied.value]);
}
function selectPreset(value: string | null | undefined) {
  const choice = saved.value.find(view => view.value === value);
  if (!choice) return;
  preset.value = choice.value;
  draft.value = choice.columns;
}
function savePreset() {
  const number = nextNumber++;
  const view = {value: `saved-${number}`, label: `Saved view ${number}`, columns: [...draft.value]};
  saved.value = [...saved.value, view];
  preset.value = view.value;
}
const reorderable = createReorderable<ProjectColumnKey>({onReorder: ({key, to}) => changeDraft(move(draft.value, key, to))});
function cancel(close: () => void) {
  changeDraft(applied.value);
  close();
}
function apply(commit: (value: readonly ProjectColumnKey[]) => void, close: () => void) {
  commit(draft.value);
  close();
}
</script>

<template>
  <VStack :gap="3" width="100%">
    <HStack :gap="3" h-align="between" v-align="center">
      <VStack :gap="0.5">
        <Heading :level="2">Projects</Heading>
        <Text type="supporting" color="secondary">Customize visible columns without changing the underlying data.</Text>
      </VStack>
      <!-- @vue-generic {readonly ProjectColumnKey[]} -->
      <ComplexSelector label="View options" is-label-hidden :value="applied" trigger-label="View Options" placement="below"
        :control-xstyle="{backgroundColor: 'var(--color-background-muted)', borderRadius: 'var(--radius-element)'}"
        :content-xstyle="contentStyle" @change="value => applied = value" @open-change="openChanged">
        <template #default="{onChange, close}">
          <div class="transfer-columns__surface">
            <header class="transfer-columns__header">
              <Heading :level="3">View Options</Heading>
              <IconButton label="Close view options" :icon="null" variant="ghost" size="sm" :on-click="close">
                <template #icon><Icon icon="close" size="sm" color="inherit" /></template>
              </IconButton>
            </header>
            <Divider />
            <div class="transfer-columns__presets">
              <Text type="label" weight="semibold">Presets</Text>
              <Selector label="Column preset" is-label-hidden :options="presetOptions" :value="preset" :on-change="selectPreset" width="100%" />
              <IconButton label="Save current columns as a preset" :icon="null" variant="secondary" size="sm" :on-click="savePreset">
                <template #icon>
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 3v10M3 8h10" /></svg>
                </template>
              </IconButton>
            </div>
            <div class="transfer-columns__list">
              <TransferList label="Table columns" is-label-hidden :options="PROJECT_TRANSFER_OPTIONS" :value="draft" :reorderable="reorderable"
                selected-label="Visible fields" available-label="Available fields" has-search search-placeholder="Search columns" has-select-all has-clear
                @change="changeDraft" />
            </div>
            <Divider />
            <footer class="transfer-columns__footer">
              <Button label="Restore columns to default" variant="ghost" :on-click="() => changeDraft(DEFAULT_PROJECT_COLUMNS)">Restore to default</Button>
              <HStack :gap="2">
                <Button label="Cancel column changes" variant="ghost" :on-click="() => cancel(close)">Cancel</Button>
                <Button label="Apply column changes" variant="primary" :on-click="() => apply(onChange, close)">Apply</Button>
              </HStack>
            </footer>
          </div>
        </template>
      </ComplexSelector>
    </HStack>
    <Section :padding="0">
      <Table :data="PROJECTS" :columns="PROJECT_COLUMNS" id-key="id" :plugins="columnSettings" has-hover text-overflow="truncate" />
    </Section>
  </VStack>
</template>

<style scoped>
.transfer-columns__surface { display: flex; flex-direction: column; min-width: 0; max-height: min(680px, calc(100vh - 32px)); }
.transfer-columns__header, .transfer-columns__footer { display: flex; align-items: center; justify-content: space-between; gap: var(--spacing-2); padding: var(--spacing-3); }
.transfer-columns__presets { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: var(--spacing-2); padding: var(--spacing-2) var(--spacing-3); }
.transfer-columns__list { min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
</style>
