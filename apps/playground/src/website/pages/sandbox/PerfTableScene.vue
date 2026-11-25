<script lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {generateRows, labColumns, type LabRow} from './tableLabData';
const rows = generateRows(1000);
</script>

<script setup lang="ts">
import {computed, ref} from 'vue';
import {VStack} from '@syntrofic/core/Stack';
import {Table, useTableSortable, useTableSortableState, type TableSortState} from '@syntrofic/core/Table';
import {TextInput} from '@syntrofic/core/TextInput';

const query = ref('');
const sort = ref<TableSortState>([]);
const filtered = computed(() => {
  const needle = query.value.trim().toLowerCase();
  return needle ? rows.filter(row => row.name.toLowerCase().includes(needle)) : rows;
});
const sorted = useTableSortableState<LabRow>({
  get data() { return filtered.value; },
  get sort() { return sort.value; },
  onSortChange: value => { sort.value = value; },
});
const plugin = useTableSortable<LabRow>({
  get sort() { return sorted.sort; },
  onSortChange: value => { sort.value = value; },
});
const plugins = {sort: plugin};
const data = computed(() => sorted.sortedData);
</script>

<template>
  <VStack :gap="3">
    <TextInput v-model:value="query" label="Filter by name" />
    <VStack class="perf-table-frame">
      <Table :data="data" :columns="labColumns" id-key="id" :plugins="plugins" />
    </VStack>
  </VStack>
</template>

<style scoped>
.perf-table-frame { block-size: 560px; }
</style>
