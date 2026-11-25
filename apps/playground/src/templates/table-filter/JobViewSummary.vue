<script setup lang="ts">
import {computed} from 'vue';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import type {PowerSearchFilter} from '@syntrofic/core/PowerSearch';
import {Text} from '@syntrofic/core/Text';
import {Token} from '@syntrofic/core/Token';
import {
  ALL_COLUMN_KEYS,
  fieldDefs,
  formatDate,
  formatMoney,
  VALUE_LABELS,
  type ViewState,
} from './jobData';
import {densities, groupings, edges} from './jobViewOptions';

const props = defineProps<{
  view: ViewState;
  filters: readonly PowerSearchFilter[];
}>();
const operatorLabels: Record<string, string> = {
  is: 'is',
  is_any_of: 'is any of',
  greater_than_or_equal: '≥',
  less_than_or_equal: '≤',
  after: 'after',
};

function valueText(raw: unknown) {
  const label = (value: unknown) =>
    VALUE_LABELS[String(value ?? '')] ?? String(value ?? '');
  return Array.isArray(raw) ? raw.map(label).join(', ') : label(raw);
}
function filterToken(filter: PowerSearchFilter) {
  const field = fieldDefs.find((candidate) => candidate.key === filter.field);
  const name = field?.label ?? filter.field;
  const operator = operatorLabels[filter.operator] ?? filter.operator;
  const raw = filter.value as {value?: unknown; unixSeconds?: number};
  const text = valueText(raw.value);
  let value = text;
  if (typeof raw.unixSeconds === 'number') {
    value = formatDate(new Date(raw.unixSeconds * 1000).toISOString(), true);
  } else if (Array.isArray(raw.value) && raw.value.length > 1) {
    value = `${valueText(raw.value[0])} +${raw.value.length - 1}`;
  } else if (field?.type === 'number' && typeof raw.value === 'number') {
    value = formatMoney(raw.value);
  }
  return {
    label: `${name} ${operator} ${value}`,
    description: `${filter.field} ${filter.operator} ${text}`,
  };
}
const filterTokens = computed(() => props.filters.map(filterToken));
const summary = computed(() => {
  const view = props.view;
  return [
    ['Columns', `${view.columnKeys.length} of ${ALL_COLUMN_KEYS.length}`],
    [
      'Density',
      densities.find((option) => option.value === view.density)?.label ??
        view.density,
    ],
    [
      'Grouping',
      groupings.find((option) => option.value === view.grouping)?.label ??
        view.grouping,
    ],
    [
      'Frozen start',
      edges[0].options.find((option) => option.value === view.stickyStart)
        ?.label ?? view.stickyStart,
    ],
    [
      'Frozen end',
      edges[1].options.find((option) => option.value === view.stickyEnd)
        ?.label ?? view.stickyEnd,
    ],
  ];
});
</script>

<template>
  <MetadataList columns="single" :label="{position: 'start', width: 104}">
    <MetadataListItem label="Filters">
      <Text v-if="filterTokens.length === 0" type="body">None</Text>
      <div v-else class="job-summary-filters">
        <Token
          v-for="(token, index) in filterTokens"
          :key="index"
          v-bind="token"
          size="sm"
        />
      </div>
    </MetadataListItem>
    <MetadataListItem
      v-for="[label, value] in summary"
      :key="label"
      :label="label"
    >
      <Text type="body">{{ value }}</Text>
    </MetadataListItem>
  </MetadataList>
</template>

<style scoped>
.job-summary-filters {
  display: flex;
  gap: var(--spacing-1);
  flex-wrap: wrap;
  min-inline-size: 0;
}
.job-summary-filters > * {
  min-inline-size: 0;
  max-inline-size: 100%;
}
</style>
