<template>
  <!-- empty 类型没有值编辑器（官方返回 null）。 -->
  <template v-if="operatorValue.type === 'empty'" />

  <CheckboxList
    v-else-if="presentation === 'bottom-sheet' && operatorValue.type === 'enum_list'"
    :label="fieldLabel ?? strings.valueEditor.values"
    is-label-hidden
    :is-disabled="isDisabled"
    :value="selectedEnumItems"
    @update:value="stageEnumList">
    <CheckboxListItem v-for="option in enumOptions" :key="option.value" :value="option.value">
      <span v-if="option.icon" aria-hidden="true"><RenderChoiceIcon :value="option.icon" /></span>
      {{ option.label }}
    </CheckboxListItem>
  </CheckboxList>

  <RadioList
    v-else-if="presentation === 'bottom-sheet' && (operatorValue.type === 'enum' || operatorValue.type === 'date_relative')"
    :label="fieldLabel ?? strings.valueEditor.value"
    is-label-hidden
    :is-disabled="isDisabled"
    :value="(operatorValue.type === 'enum' ? enumCurrentValue : dateRelativeCurrentValue) ?? ''"
    @change="stageSingleChoice">
    <RadioListItem
      v-for="option in operatorValue.type === 'enum' ? enumOptions : relativeDateOptions"
      :key="option.value"
      :value="option.value">
      <span v-if="option.icon" aria-hidden="true"><RenderChoiceIcon :value="option.icon" /></span>
      {{ option.label }}
    </RadioListItem>
  </RadioList>

  <!-- string：有 searchSource 用 Typeahead，否则 TextInput。 -->
  <template v-else-if="operatorValue.type === 'string'">
    <Typeahead
      v-if="stringSource"
      :label="strings.valueEditor.value"
      is-label-hidden
      :is-disabled="isDisabled"
      :search-source="stringSource"
      :value="stringItem"
      :width="editorWidth"
      :placeholder="strings.valueEditor.searchPlaceholder"
      :debounce-ms="150"
      :max-menu-items="maxMenuItems"
      @change="handleStringTypeaheadChange"
    />
    <TextInput
      v-else
      :label="strings.valueEditor.value"
      is-label-hidden
      :is-disabled="isDisabled"
      :value="stringCurrentValue"
      :width="editorWidth"
      :placeholder="strings.valueEditor.enterValuePlaceholder"
      @update:value="handleStringInput"
    />
  </template>

  <Tokenizer
    v-else-if="operatorValue.type === 'string_list'"
    :label="presentation === 'bottom-sheet' ? fieldLabel ?? strings.valueEditor.values : strings.valueEditor.values"
    is-label-hidden
    :is-disabled="isDisabled"
    :search-source="operatorValue.searchSource ?? emptySource"
    :value="stringListItems"
    :placeholder="strings.valueEditor.addValuesPlaceholder"
    :debounce-ms="operatorValue.searchSource ? 150 : 0"
    :has-create="operatorValue.isArbitraryStringAllowed || !operatorValue.searchSource"
    :max-menu-items="maxMenuItems"
    :presentation="presentation"
    :width="editorWidth"
    @update:value="handleStringListChange" />

  <!-- integer / float -->
  <template
    v-else-if="
      operatorValue.type === 'integer' || operatorValue.type === 'float'
    ">
    <NumberInput
      :label="strings.valueEditor.value"
      is-label-hidden
      :is-disabled="isDisabled"
      :value="numberCurrentValue"
      :min="operatorValue.minValue ?? null"
      :max="operatorValue.maxValue ?? null"
      :units="operatorValue.units ?? null"
      :is-integer-only="operatorValue.type === 'integer'"
      :placeholder="strings.valueEditor.enterNumberPlaceholder"
      :width="editorWidth"
      :on-enter="handleNumberEnter"
      :on-key-down="handleInnerEnter"
      @change="handleNumberChange"
      @focus="pendingNumber = null"
      @input="handleNumberInput" />
  </template>

  <!-- time -->
  <template v-else-if="operatorValue.type === 'time'">
    <TimeInput
      :label="strings.valueEditor.time"
      is-label-hidden
      entry-error-behavior="complete"
      :is-disabled="isDisabled"
      :value="timeCurrentValue"
      :width="editorWidth"
      :min="(operatorValue.minValue as ISOTimeString | undefined) ?? undefined"
      :max="(operatorValue.maxValue as ISOTimeString | undefined) ?? undefined"
      @change="handleTimeChange" />
  </template>

  <template v-else-if="operatorValue.type === 'date_absolute'">
    <DateInput
      v-if="isDateOnly"
      :label="strings.valueEditor.date"
      is-label-hidden
      entry-error-behavior="complete"
      :is-disabled="isDisabled"
      :value="absoluteDate"
      :width="editorWidth"
      @update:value="handleAbsoluteDateChange" />
    <HStack v-else :gap="2" wrap="wrap">
      <DateInput
        :label="strings.valueEditor.date"
        is-label-hidden
        entry-error-behavior="complete"
        :is-disabled="isDisabled"
        :value="absoluteDate ?? pendingDate"
        :width="editorWidth"
        @update:value="handleDateTimeDateChange" />
      <TimeInput
        :label="strings.valueEditor.time"
        is-label-hidden
        entry-error-behavior="complete"
        :is-disabled="isDisabled"
        :value="absoluteTime ?? pendingTime"
        :width="editorWidth"
        @change="handleDateTimeTimeChange" />
    </HStack>
  </template>

  <!-- date_relative：Selector（官方同一套相对日期选项）。 -->
  <template v-else-if="operatorValue.type === 'date_relative'">
    <Selector
      :label="strings.valueEditor.relativeDate"
      is-label-hidden
      :is-disabled="isDisabled"
      :options="relativeDateOptions"
      :value="dateRelativeCurrentValue ?? undefined"
      @change="handleRelativeDateChange" />
  </template>

  <template v-else-if="operatorValue.type === 'date_range'">
    <div v-if="presentation === 'bottom-sheet'" :inert="isDisabled || undefined">
      <Calendar mode="range" :value="rangeValue" @change="handleRangeChange" />
    </div>
    <div v-else @keydown="handleInnerEnter">
      <DateRangeInput
        :label="strings.valueEditor.dateRange"
        is-label-hidden
        :is-disabled="isDisabled"
        :value="rangeValue"
        :has-clear="false"
        @change="handleRangeChange" />
    </div>
  </template>

  <!-- enum -->
  <template v-else-if="operatorValue.type === 'enum'">
    <Selector
      :label="strings.valueEditor.value"
      is-label-hidden
      :is-disabled="isDisabled"
      :options="enumOptions"
      :value="enumCurrentValue ?? undefined"
      @change="handleEnumChange" />
  </template>

  <Tokenizer
    v-else-if="operatorValue.type === 'enum_list'"
    :label="strings.valueEditor.values"
    is-label-hidden
    :is-disabled="isDisabled"
    :search-source="enumListSource"
    :value="enumListItems"
    :placeholder="strings.valueEditor.selectValuesPlaceholder"
    has-entries-on-focus
    :debounce-ms="0"
    :max-menu-items="enumItems.length"
    presentation="popover"
    @update:value="handleEnumListChange" />

  <Tokenizer
    v-else-if="operatorValue.type === 'entity_list'"
    :label="presentation === 'bottom-sheet' ? fieldLabel ?? strings.valueEditor.entities : strings.valueEditor.entities"
    is-label-hidden
    :is-disabled="isDisabled"
    :search-source="operatorValue.searchSource ?? emptySource"
    :value="entityItems"
    :render-item="operatorValue.renderItem"
    :placeholder="strings.valueEditor.searchPlaceholder"
    :debounce-ms="operatorValue.searchSource ? 150 : 0"
    :max-menu-items="maxMenuItems"
    :presentation="presentation"
    :width="editorWidth"
    @update:value="handleEntityChange" />

  <!-- custom：渲染官方约定形状的 Vue 组件。 -->
  <template v-else-if="operatorValue.type === 'custom'">
    <component
      :is="operatorValue.Editor"
      :is-disabled="isDisabled"
      :on-change="handleCustomChange"
      :placeholder="strings.valueEditor.enterValuePlaceholder"
      :value="customCurrentValue" />
  </template>

  <!-- Nested filters use PowerSearchNestedEditor in their parent. -->
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/PowerSearch/PowerSearchValueEditor.tsx（1200 行）

/**
 * @file PowerSearchValueEditor.vue
 * @input OperatorValue / FilterValue / onChange(value, shouldSave?) / config
 * @output 按值类型渲染对应编辑器
 * @position PowerSearch 弹层和 BottomSheet 的共用值编辑器。
 */

import {computed, ref} from 'vue';
import {useLocale} from '../../i18n';
import {Calendar} from '../Calendar';
import {CheckboxList, CheckboxListItem} from '../CheckboxList';
import {DateInput, type ISODateString} from '../DateInput';
import {DateRangeInput, type DateRange} from '../DateRangeInput';
import {HStack} from '../Stack';
import {NumberInput, resolveNumberInputCommit} from '../NumberInput';
import {RadioList, RadioListItem} from '../RadioList';
import {Selector} from '../Selector';
import {TextInput} from '../TextInput';
import {TimeInput, type ISOTimeString} from '../TimeInput';
import {Tokenizer} from '../Tokenizer';
import {createStaticSource, Typeahead} from '../Typeahead';
import type {SearchSource, SearchableItem, TypeaheadValue} from '../Typeahead';
import {usePowerSearchStrings} from './PowerSearch.strings';
import {
  isoDateToUnixSeconds,
  isoDateTimeToUnixSeconds,
  resolveDateZone,
  resolveDateTimeRangePart,
  unixSecondsToISODate,
  unixSecondsToISODateTime,
} from './format';
import type {InternalConfig} from './internalConfig';
import {toVNodeContent} from './render';
import type {
  EnumItem,
  FilterValue,
  OperatorValue,
  PowerSearchContent,
} from './PowerSearch.types';

defineOptions({name: 'PowerSearchValueEditor'});

const props = withDefaults(
  defineProps<{
    operatorValue: OperatorValue;
    filterValue: FilterValue | undefined;
    onChange: (value: FilterValue, shouldSave?: boolean) => void;
    onEnter?: () => void;
    config: InternalConfig;
    maxMenuItems?: number;
    isDisabled?: boolean;
    timezoneID?: string;
    onUnstage?: () => void;
    presentation?: 'popover' | 'bottom-sheet';
    fieldLabel?: string;
  }>(),
  {
    onEnter: undefined,
    maxMenuItems: undefined,
    isDisabled: false,
    timezoneID: undefined,
    onUnstage: undefined,
    presentation: 'popover',
    fieldLabel: undefined,
  },
);

// 共享 i18n 文案门面（Provider 感知；无 Provider 回退英文）。
const strings = usePowerSearchStrings();
const locale = useLocale();
const editorWidth = computed(() => props.presentation === 'bottom-sheet' ? '100%' : undefined);
const emptySource: SearchSource = {search: () => [], bootstrap: () => []};

// ---------------------------------------------------------------------------
// 官方 buildRelativeDateOptions
// ---------------------------------------------------------------------------

const RELATIVE_DATE_UNITS = [
  {
    unit: 'day',
    amounts: [1, 3, 7, 14, 30],
    ago: strings.valueEditor.relativeDaysAgo,
    fromNow: strings.valueEditor.relativeDaysFromNow,
  },
  {
    unit: 'week',
    amounts: [1, 2, 4],
    ago: strings.valueEditor.relativeWeeksAgo,
    fromNow: strings.valueEditor.relativeWeeksFromNow,
  },
  {
    unit: 'month',
    amounts: [1, 3, 6, 12],
    ago: strings.valueEditor.relativeMonthsAgo,
    fromNow: strings.valueEditor.relativeMonthsFromNow,
  },
] as const;

/** 官方 `buildRelativeDateOptions`：相对日期选项（过去/未来按 flags）。 */
function buildRelativeDateOptions(
  operatorValue: OperatorValue & {type: 'date_relative'},
): EnumItem[] {
  const result: {value: string; label: string}[] = [];
  for (const {unit, amounts, ago, fromNow} of RELATIVE_DATE_UNITS) {
    for (const amount of amounts) {
      if (operatorValue.isPastAllowed !== false) {
        result.push({
          value: `${amount}${unit[0]}_ago`,
          label: ago(amount),
        });
      }
      if (operatorValue.isFutureAllowed !== false) {
        result.push({
          value: `${amount}${unit[0]}_from_now`,
          label: fromNow(amount),
        });
      }
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// string
// ---------------------------------------------------------------------------

const stringCurrentValue = computed(() =>
  props.filterValue?.type === 'string' ? props.filterValue.value : '',
);

const stringSource = computed(() =>
  props.operatorValue.type === 'string' ? props.operatorValue.searchSource : undefined,
);
const stringItem = computed(() => {
  const value = stringCurrentValue.value;
  return value ? {id: value, label: value} : null;
});

function handleStringInput(value: string): void {
  props.onChange({type: 'string', value});
}

function handleStringTypeaheadChange(value: TypeaheadValue): void {
  if (value == null) handleStringInput('');
  else props.onChange({type: 'string', value: typeof value === 'string' ? value : value.label}, true);
}

const stringListItems = computed<SearchableItem[]>(() =>
  props.filterValue?.type === 'string_list'
    ? props.filterValue.value.map(value => ({id: value, label: value}))
    : [],
);

function handleStringListChange(items: SearchableItem[]): void {
  props.onChange({type: 'string_list', value: items.map(item => item.label)});
}

// ---------------------------------------------------------------------------
// integer / float
// ---------------------------------------------------------------------------

const numberCurrentValue = computed<number | null>(() => {
  const value = props.filterValue;
  if (value?.type === 'integer' || value?.type === 'float') {
    return value.value;
  }
  return null;
});

const pendingNumber = ref<ReturnType<typeof resolveNumberInputCommit> | null>(null);

function stageNumber(value: number, shouldSave?: boolean): void {
  props.onChange(
    props.operatorValue.type === 'integer'
      ? {type: 'integer', value}
      : {type: 'float', value},
    shouldSave,
  );
}

function handleNumberChange(value: number | null): void {
  if (value != null) stageNumber(value);
  else props.onUnstage?.();
}

function handleNumberInput(event: Event): void {
  const operator = props.operatorValue;
  if (props.isDisabled || (operator.type !== 'integer' && operator.type !== 'float')) return;
  const decision = resolveNumberInputCommit((event.target as HTMLInputElement).value, {
    min: operator.minValue,
    max: operator.maxValue,
    isIntegerOnly: operator.type === 'integer',
    locale: locale.value,
    hasClear: false,
  });
  pendingNumber.value = decision;
  if (props.presentation !== 'bottom-sheet') return;
  if (decision.type === 'commit') stageNumber(decision.value);
  else props.onUnstage?.();
}

function handleNumberEnter(): void {
  const decision = pendingNumber.value;
  pendingNumber.value = null;
  if (decision == null) props.onEnter?.();
  else if (decision.type === 'commit') stageNumber(decision.value, true);
}

function handleInnerEnter(event: KeyboardEvent): void {
  if (event.key === 'Enter') event.stopPropagation();
}

// ---------------------------------------------------------------------------
// time
// ---------------------------------------------------------------------------

const timeCurrentValue = computed<ISOTimeString | undefined>(() =>
  props.filterValue?.type === 'time'
    ? (props.filterValue.value as ISOTimeString)
    : undefined,
);

function handleTimeChange(value: string | undefined): void {
  if (value != null) {
    props.onChange({type: 'time', value});
  }
}

// ---------------------------------------------------------------------------
// date_absolute / date_range
// ---------------------------------------------------------------------------

const isDateOnly = computed(() =>
  props.operatorValue.type !== 'date_absolute' || props.operatorValue.isDateOnly !== false,
);
const dateZone = computed(() => resolveDateZone(props.timezoneID, isDateOnly.value));
const absoluteParts = computed<{date?: ISODateString; time?: ISOTimeString}>(() => {
  const filter = props.filterValue;
  if (filter?.type !== 'date_absolute') return {};
  if (isDateOnly.value) {
    return {date: unixSecondsToISODate(filter.unixSeconds, dateZone.value) as ISODateString};
  }
  const [date, time] = unixSecondsToISODateTime(filter.unixSeconds, dateZone.value).split('T');
  return {date: date as ISODateString, time: time as ISOTimeString};
});
const absoluteDate = computed(() => absoluteParts.value.date);
const absoluteTime = computed(() => absoluteParts.value.time);
const pendingDate = ref<ISODateString>();
const pendingTime = ref<ISOTimeString>();

function handleAbsoluteDateChange(value: ISODateString | undefined): void {
  if (value != null) props.onChange({
    type: 'date_absolute',
    unixSeconds: isoDateToUnixSeconds(value, dateZone.value),
  });
}

function commitDateTime(date: ISODateString | undefined, time: ISOTimeString | undefined): void {
  if (date == null || time == null) return;
  props.onChange({
    type: 'date_absolute',
    unixSeconds: isoDateTimeToUnixSeconds(`${date}T${time}`, dateZone.value),
  });
}

function handleDateTimeDateChange(date: ISODateString | undefined): void {
  pendingDate.value = date;
  commitDateTime(date, absoluteTime.value ?? pendingTime.value);
}

function handleDateTimeTimeChange(time: ISOTimeString | undefined): void {
  pendingTime.value = time;
  commitDateTime(absoluteDate.value ?? pendingDate.value, time);
}

const rangeZone = computed(() => resolveDateZone(props.timezoneID, true));
const rangeValue = computed<DateRange | null>(() => {
  if (props.filterValue?.type !== 'date_range') return null;
  const nowSeconds = Date.now() / 1000;
  const {start, end} = props.filterValue.value;
  return {
    start: unixSecondsToISODate(resolveDateTimeRangePart(start, nowSeconds), rangeZone.value) as ISODateString,
    end: unixSecondsToISODate(resolveDateTimeRangePart(end, nowSeconds), rangeZone.value) as ISODateString,
  };
});

function handleRangeChange(value: DateRange | ISODateString | null): void {
  if (value == null || typeof value === 'string') return;
  props.onChange({
    type: 'date_range',
    value: {
      start: {type: 'ABSOLUTE', unixSeconds: isoDateToUnixSeconds(value.start, rangeZone.value)},
      end: {type: 'ABSOLUTE', unixSeconds: isoDateToUnixSeconds(value.end, rangeZone.value)},
    },
  });
}

// ---------------------------------------------------------------------------
// date_relative
// ---------------------------------------------------------------------------

const relativeDateOptions = computed(() => {
  if (props.operatorValue.type !== 'date_relative') return [];
  return buildRelativeDateOptions(props.operatorValue);
});

const dateRelativeCurrentValue = computed(() =>
  props.filterValue?.type === 'date_relative'
    ? props.filterValue.value
    : undefined,
);

function handleRelativeDateChange(value: string | null): void {
  if (value != null) {
    props.onChange({type: 'date_relative', value}, true);
  }
}

// ---------------------------------------------------------------------------
// enum / enum_list
// ---------------------------------------------------------------------------

const enumOptions = computed<EnumItem[]>(() => {
  if (
    props.operatorValue.type !== 'enum' &&
    props.operatorValue.type !== 'enum_list'
  ) {
    return [];
  }
  return [...props.operatorValue.values];
});

const enumCurrentValue = computed(() =>
  props.filterValue?.type === 'enum' ? props.filterValue.value : undefined,
);

function handleEnumChange(value: string | null): void {
  if (value != null) {
    props.onChange({type: 'enum', value}, true);
  }
}

const enumItems = computed(() => enumOptions.value.map(option => ({
  id: option.value,
  label: option.label,
})));
const enumListSource = computed(() => createStaticSource(enumItems.value));
const enumListItems = computed<SearchableItem[]>(() => {
  if (props.filterValue?.type !== 'enum_list') return [];
  return props.filterValue.value.map(id => ({
    id,
    label: enumItems.value.find(item => item.id === id)?.label ?? id,
  }));
});

const selectedEnumItems = computed(() =>
  props.filterValue?.type === 'enum_list' ? [...props.filterValue.value] : [],
);

function stageEnumList(value: string[]): void {
  props.onChange({type: 'enum_list', value});
}

function stageSingleChoice(value: string): void {
  const type = props.operatorValue.type;
  if (type === 'enum' || type === 'date_relative') props.onChange({type, value});
}

function handleEnumListChange(items: SearchableItem[]): void {
  stageEnumList(items.map(item => item.id));
}

function RenderChoiceIcon({value}: {value: PowerSearchContent}) {
  return toVNodeContent(value);
}

const entityItems = computed<SearchableItem[]>(() =>
  props.filterValue?.type === 'entity_list'
    ? props.filterValue.value.map(entity => ({
        id: entity.id,
        label: entity.label,
        auxiliaryData: entity.photo ? {photo: entity.photo} : undefined,
      }))
    : [],
);

function handleEntityChange(items: SearchableItem[]): void {
  props.onChange({
    type: 'entity_list',
    value: items.map(({id, label, auxiliaryData}) => {
      const photo = (auxiliaryData as {photo?: string} | undefined)?.photo;
      return {id, label, ...(photo ? {photo} : {})};
    }),
  });
}

// ---------------------------------------------------------------------------
// custom
// ---------------------------------------------------------------------------

const customCurrentValue = computed(() =>
  props.filterValue?.type === 'custom' ? props.filterValue.value : null,
);

function handleCustomChange(value: string | null): void {
  if (value != null) {
    props.onChange({type: 'custom', value});
  }
}

</script>
