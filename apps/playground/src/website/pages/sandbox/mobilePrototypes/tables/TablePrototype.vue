<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {VStack} from '@syntrofic/core/Stack';
import {Table} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import PrototypeDrawer from '../PrototypeDrawer.vue';
import PrototypeScreen from '../PrototypeScreen.vue';
import PrototypeSheet from '../PrototypeSheet.vue';
import OverlayNote from '../overlays/OverlayNote.vue';
import FilterLauncher from './FilterLauncher.vue';
import StatusFilters from './StatusFilters.vue';
import {filterColumns, rows, tableColumns, wideColumns, wideRows} from './tablePrototypeData';

const props = defineProps<{id: string; tablet?: boolean; alternate?: boolean}>();
const open = ref(false);
const selected = ref<string[]>(['Degraded', 'Down']);
const filtered = computed(() => rows.filter(row => selected.value.includes(row.status)));
const filterTableColumns = computed(() => props.tablet ? tableColumns : filterColumns);
const basePhoneFilter = computed(() => !props.tablet && !props.alternate);
</script>

<template>
  <PrototypeScreen v-if="id === 'table'" title="Table">
    <template v-if="tablet">
      <OverlayNote>
        Above the breakpoint the full table fits, so it stays a <b>real table</b> with every column visible —
        the card-stack reflow only kicks in on narrow screens.
      </OverlayNote>
      <Table :data="[...rows]" :columns="tableColumns" id-key="name" has-hover />
    </template>
    <template v-else>
      <OverlayNote>
        Wide tables don't fit. The default reflow is a <b>card stack</b> that keeps <b>priority columns</b>
        (name + status) prominent and demotes the rest to labelled fields.
      </OverlayNote>
      <div class="prototype-table__cards">
        <Card v-for="row in rows" :key="row.name">
          <div class="prototype-table__card-title">
            <Text type="body" weight="semibold">{{ row.name }}</Text>
            <Badge :label="row.status" :variant="row.variant" />
          </div>
          <div class="prototype-table__card-meta">
            <div>
              <Text type="supporting">Owner</Text>
              <div><Text type="body">{{ row.owner }}</Text></div>
            </div>
            <div>
              <Text type="supporting">Latency</Text>
              <div><Text type="body">{{ row.latency }}</Text></div>
            </div>
          </div>
        </Card>
      </div>
      <Text type="label">Alternative · horizontal scroll</Text>
      <OverlayNote>
        When every column matters (dense, comparison-heavy data) the table can instead
        <b>keep its shape and scroll sideways</b> — columns get fixed widths so they never squish.
        Swipe the table left / right.
      </OverlayNote>
      <Table :data="wideRows" :columns="wideColumns" id-key="name" />
    </template>
  </PrototypeScreen>

  <template v-else-if="id === 'tablefilter'">
    <div v-if="basePhoneFilter" class="prototype-table-filter">
      <div class="prototype-table-filter__heading"><Heading :level="2">Table filter</Heading></div>
      <FilterLauncher :count="selected.length" class="prototype-table-filter__launcher" @open="open = true" />
      <div class="prototype-table-filter__results">
        <OverlayNote>
          The filtering plugin's controls move into a <b>non-modal bottom sheet</b> (no scrim) triggered by a Filter
          button. The list behind stays <b>live and scrollable</b>, and toggles apply immediately so you can watch
          results update while the sheet is open.
        </OverlayNote>
        <Table :data="filtered" :columns="filterTableColumns" id-key="name" />
      </div>
    </div>

    <PrototypeScreen v-else title="Table filter">
      <OverlayNote v-if="alternate">
        Same live filter, but the controls open in a <b>non-modal side drawer</b> instead of a bottom sheet.
        It stays anchored to the edge while you scan the table, which suits a filter you keep open —
        the list behind stays <b>live</b> and toggles apply immediately.
      </OverlayNote>
      <OverlayNote v-else>
        On a wide screen the filter controls open a <b>non-modal sheet</b> (no scrim) so the real
        <b>Table</b> behind stays live — toggling a status updates the rows immediately.
      </OverlayNote>
      <FilterLauncher :count="selected.length" @open="open = true" />
      <Table :data="filtered" :columns="filterTableColumns" id-key="name" :has-hover="tablet" />
    </PrototypeScreen>

    <PrototypeDrawer v-if="alternate" :open="open" :scrim="false" side="end" title="Filters" @close="open = false">
      <VStack :gap="4" height="100%" justify="between">
        <StatusFilters :value="selected" @change="selected = $event" />
        <VStack :gap="2">
          <Button label="Reset" variant="ghost" class="prototype-table__full-button" :on-click="() => selected = []" />
          <Button label="Done" variant="primary" class="prototype-table__full-button" :on-click="() => open = false" />
        </VStack>
      </VStack>
    </PrototypeDrawer>
    <PrototypeSheet v-else :open="open" :scrim="false" height="hug" title="Filters" @close="open = false">
      <template #header-accessory>
        <Button label="Reset" variant="ghost" size="sm" :on-click="() => selected = []" />
      </template>
      <StatusFilters :value="selected" @change="selected = $event" />
      <template #footer>
        <Button label="Done" variant="primary" class="prototype-table__full-button" :on-click="() => open = false" />
      </template>
    </PrototypeSheet>
  </template>
</template>

<style scoped>
.prototype-table__cards { display: flex; flex-direction: column; gap: 10px; }
.prototype-table__card-title { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.prototype-table__card-meta { display: flex; gap: 20px; margin-top: 8px; }
.prototype-table__full-button { width: 100%; }
.prototype-table-filter { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.prototype-table-filter__heading { padding: 4px 20px 12px; }
.prototype-table-filter__launcher { padding: 0 20px 12px; }
.prototype-table-filter__results { flex: 1; overflow-y: auto; padding: 0 20px 20px; display: flex; flex-direction: column; gap: 10px; }
</style>
