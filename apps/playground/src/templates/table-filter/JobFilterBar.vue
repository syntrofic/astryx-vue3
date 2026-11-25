<script setup lang="ts">
import {computed, h, ref, watch} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {ComplexSelector} from '@syntrofic/core/ComplexSelector';
import {Link} from '@syntrofic/core/Link';
import {MultiSelector} from '@syntrofic/core/MultiSelector';
import {OverflowList} from '@syntrofic/core/OverflowList';
import type {PowerSearchFilter} from '@syntrofic/core/PowerSearch';
import {Selector} from '@syntrofic/core/Selector';
import {Slider} from '@syntrofic/core/Slider';
import {Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {ToggleButton} from '@syntrofic/core/ToggleButton';
import {AdjustmentsIcon, SearchIcon} from './jobIcons';
import JobFilterOverflow from './JobFilterOverflow.vue';
import {
  formatMoney,
  MULTI_FILTER_FIELDS,
  PRESET_FILTERS,
  PRIORITY_META,
  QUOTE_MAX,
  QUOTE_MIN,
  QUOTE_STEP,
} from './jobData';

const props = defineProps<{
  filters: readonly PowerSearchFilter[];
  query: string;
  resultCount: number;
  compact: boolean;
}>();
const emit = defineEmits<{
  'update:query': [query: string];
  change: [filters: PowerSearchFilter[]];
  clear: [];
  'power-search': [];
}>();
const chrome = {
  border: 'var(--border-width) solid var(--color-border-emphasized)',
  borderRadius: 'var(--radius-element)',
};
const fill = {backgroundColor: 'var(--color-overlay-pressed)'};
const priorityOptions = Object.entries(PRIORITY_META).map(
  ([value, {label}]) => ({value, label}),
);
const active = (field: string) =>
  props.filters.find((filter) => filter.field === field);
function changeField(field: string, next: PowerSearchFilter[]) {
  emit('change', [
    ...props.filters.filter((filter) => filter.field !== field),
    ...next,
  ]);
}
function valuesFor(field: string) {
  const clause = active(field)?.value;
  return clause?.type === 'enum_list'
    ? [...clause.value]
    : clause?.type === 'enum'
      ? [clause.value]
      : [];
}
function bound(operator: string, fallback: number) {
  const value = props.filters.find(
    (clause) => clause.field === 'quoted' && clause.operator === operator,
  )?.value;
  return value?.type === 'integer' || value?.type === 'float'
    ? Number(value.value)
    : fallback;
}
const quoteLow = computed(() => bound('greater_than_or_equal', QUOTE_MIN));
const quoteHigh = computed(() => bound('less_than_or_equal', QUOTE_MAX));
const draft = ref<[number, number]>([quoteLow.value, quoteHigh.value]);
watch([quoteLow, quoteHigh], ([low, high]) => {
  draft.value = [low, high];
});
const hasQuote = computed(
  () => quoteLow.value > QUOTE_MIN || quoteHigh.value < QUOTE_MAX,
);
const quoteLabel = computed(() => {
  if (!hasQuote.value) return undefined;
  const low = formatMoney(quoteLow.value);
  const high = formatMoney(quoteHigh.value);
  if (quoteLow.value > QUOTE_MIN)
    return quoteHigh.value < QUOTE_MAX
      ? `Quote ${low} – ${high}`
      : `Quote over ${low}`;
  return `Quote under ${high}`;
});
function commitQuote([min, max]: [number, number]) {
  draft.value = [min, max];
  const next: PowerSearchFilter[] = [];
  if (min > QUOTE_MIN)
    next.push({
      field: 'quoted',
      operator: 'greater_than_or_equal',
      value: {type: 'integer', value: min},
    });
  if (max < QUOTE_MAX)
    next.push({
      field: 'quoted',
      operator: 'less_than_or_equal',
      value: {type: 'integer', value: max},
    });
  changeField('quoted', next);
}
function quoteControl() {
  return h(
    ComplexSelector,
    {
      key: 'quote',
      label: 'Quote filter',
      isLabelHidden: true,
      placeholder: 'Quote',
      triggerLabel: quoteLabel.value,
      size: 'sm',
      value: draft.value,
      contentXstyle: {width: '300px'},
      controlXstyle: hasQuote.value ? fill : undefined,
      onChange: (value: unknown) => {
        if (Array.isArray(value)) commitQuote(value as [number, number]);
      },
    },
    {
      default: ({
        onChange,
        close,
      }: {
        onChange: (value: [number, number]) => void;
        close: () => void;
      }) =>
        h('div', {class: 'job-quote-content'}, [
          h(Text, {type: 'label'}, {default: () => 'Quote range'}),
          h(
            Text,
            {type: 'large', hasTabularNumbers: true},
            {
              default: () =>
                `${formatMoney(draft.value[0])} – ${formatMoney(draft.value[1])}`,
            },
          ),
          h(Slider, {
            label: 'Quote range',
            isLabelHidden: true,
            value: draft.value,
            min: QUOTE_MIN,
            max: QUOTE_MAX,
            step: QUOTE_STEP,
            valueDisplay: 'none',
            formatValue: formatMoney,
            minStepsBetweenThumbs: 1,
            width: '100%',
            onChange: (next: number | [number, number]) => {
              if (Array.isArray(next)) draft.value = next;
            },
            onChangeEnd: (next: number | [number, number]) => {
              if (Array.isArray(next)) onChange(next);
            },
          }),
          h('div', {class: 'job-range-endpoints'}, [
            formatMoney(QUOTE_MIN),
            h('span', formatMoney(QUOTE_MAX)),
          ]),
          h('div', {class: 'job-quote-actions'}, [
            h(Button, {
              label: 'Clear',
              size: 'sm',
              variant: 'ghost',
              isDisabled: !hasQuote.value,
              onClick: () => onChange([QUOTE_MIN, QUOTE_MAX]),
            }),
            h(Button, {
              label: 'Done',
              size: 'sm',
              variant: 'secondary',
              onClick: close,
            }),
          ]),
        ]),
    },
  );
}
function controls() {
  return [
    ...PRESET_FILTERS.map(({key, label, filter}) => {
      const pressed = props.filters.some(
        (clause) => JSON.stringify(clause) === JSON.stringify(filter),
      );
      return h(ToggleButton, {
        key,
        label,
        size: 'sm',
        isPressed: pressed,
        xstyle: pressed
          ? chrome
          : [
              chrome,
              {
                backgroundColor: 'var(--color-background-surface)',
                color: 'var(--color-text-secondary)',
              },
            ],
        onPressedChange: () =>
          changeField(filter.field, pressed ? [] : [filter]),
      });
    }),
    ...MULTI_FILTER_FIELDS.map((field) => {
      const value = valuesFor(field.key);
      return h(MultiSelector, {
        key: field.key,
        label: `${field.label} filter`,
        isLabelHidden: true,
        placeholder: field.label,
        size: 'sm',
        hasClear: true,
        triggerDisplay: 'labels',
        formatValue: (items) =>
          items.length > 1
            ? `${items[0]?.label}, +${items.length - 1}`
            : (items[0]?.label ?? ''),
        options: [...field.options],
        value,
        controlXstyle: value.length ? fill : undefined,
        onChange: (next: string[]) =>
          changeField(
            field.key,
            next.length
              ? [
                  {
                    field: field.key,
                    operator: 'is_any_of',
                    value: {type: 'enum_list', value: next},
                  },
                ]
              : [],
          ),
      });
    }),
    h(Selector, {
      key: 'priority',
      label: 'Priority filter',
      isLabelHidden: true,
      placeholder: 'Priority',
      size: 'sm',
      hasClear: true,
      options: priorityOptions,
      value: valuesFor('priority')[0] ?? null,
      renderValue: (option) => `Priority is ${option.label ?? option.value}`,
      controlXstyle: active('priority') ? fill : undefined,
      onChange: (value: string | null) =>
        changeField(
          'priority',
          value
            ? [
                {
                  field: 'priority',
                  operator: 'is',
                  value: {type: 'enum', value},
                },
              ]
            : [],
        ),
    }),
    quoteControl(),
  ];
}
const renderFilters = () =>
  h(
    OverflowList,
    {behavior: 'observeParent', gap: 2, minVisibleItems: props.compact ? 0 : 1},
    {
      default: controls,
      overflow: ({items}) =>
        h(JobFilterOverflow, {items, compact: props.compact}),
    },
  );
</script>

<template>
  <div class="job-filter-row">
    <div class="job-filter-search">
      <TextInput
        :value="query"
        label="Search jobs"
        is-label-hidden
        placeholder="Job name"
        size="sm"
        width="100%"
        :start-icon="SearchIcon"
        @update:value="emit('update:query', $event)"
      />
    </div>
    <div class="job-filter-overflow">
      <component :is="renderFilters" />
      <div class="job-filter-readout">
        <ToggleButton
          label="Power search"
          tooltip="Power search"
          is-icon-only
          size="sm"
          :icon="AdjustmentsIcon"
          @pressed-change="emit('power-search')"
        />
        <Text type="supporting" color="secondary"
          >{{ resultCount }}
          {{ resultCount === 1 ? 'result' : 'results' }}</Text
        >
        <template v-if="filters.length || query">
          <Text type="supporting" color="secondary">•</Text>
          <Link type="supporting" @click="emit('clear')">Clear all</Link>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.job-filter-row {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  flex-wrap: nowrap;
  min-height: 32px;
}
.job-filter-search {
  flex: 0 1 auto;
  width: 120px;
  min-inline-size: 120px;
}
.job-filter-search:focus-within {
  width: 240px;
}
.job-filter-overflow {
  --readout-reserve: 184px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  flex: 1 100 auto;
  min-inline-size: calc(44px + var(--readout-reserve));
  padding-inline-end: var(--readout-reserve);
}
.job-filter-readout {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  gap: var(--spacing-2);
  margin-inline-start: var(--spacing-2);
  margin-inline-end: calc(-1 * var(--readout-reserve));
  white-space: nowrap;
}
@container filter-row (max-width: 355px) {
  .job-filter-row {
    flex-wrap: wrap;
  }
}
</style>

<style>
.job-quote-content {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}
.job-range-endpoints,
.job-quote-actions {
  display: flex;
  justify-content: space-between;
}
.job-range-endpoints {
  color: var(--color-text-secondary);
  font-size: var(--text-supporting-size);
}
.job-quote-actions {
  padding-block-start: var(--spacing-2);
  border-block-start: var(--border-width) solid var(--color-border);
}
</style>
