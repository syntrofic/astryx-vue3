<template>
  <TextInput
    v-if="operator.type === 'string'"
    :label="label"
    is-label-hidden
    :value="stringValue"
    :placeholder="label"
    :size="size"
    :has-clear="hasClear"
    @change="emit('change', $event || null)" />
  <NumberInput
    v-else-if="operator.type === 'integer' || operator.type === 'float'"
    :label="label"
    is-label-hidden
    :value="numberValue"
    :placeholder="label"
    :size="size"
    :min="operator.minValue ?? null"
    :max="operator.maxValue ?? null"
    :step="operator.type === 'integer' ? 1 : null"
    :has-clear="hasClear"
    @change="commitNumber"
    @focus="editStartValue = numberValue"
    @input="previewNumber"
    @blur="restoreRejectedNumber"
    @keydown.enter="restoreRejectedNumber" />
  <Selector
    v-else-if="operator.type === 'enum'"
    :label="label"
    is-label-hidden
    :options="enumOptions"
    :value="hasClear && !stringValue ? null : stringValue"
    :placeholder="allLabel"
    :size="size"
    :has-clear="hasClear"
    @change="emit('change', $event || null)" />
  <MultiSelector
    v-else-if="operator.type === 'enum_list'"
    :label="label"
    is-label-hidden
    :options="enumOptions"
    :value="listValue"
    :placeholder="allLabel"
    :size="size"
    has-select-all
    :has-search="false"
    :has-clear="hasClear"
    @change="emit('change', $event.length > 0 ? $event : null)" />
  <DateInput
    v-else-if="operator.type === 'date_absolute'"
    :label="label"
    is-label-hidden
    :value="dateValue"
    entry-error-behavior="complete"
    :size="size"
    :has-clear="hasClear"
    @change="emit('change', $event ?? null)" />
  <TimeInput
    v-else-if="operator.type === 'time'"
    :label="label"
    is-label-hidden
    :value="timeValue"
    entry-error-behavior="complete"
    :size="size"
    :has-clear="hasClear"
    @change="emit('change', $event ?? null)" />
  <Tokenizer
    v-else-if="operator.type === 'string_list' || operator.type === 'entity_list'"
    :label="label"
    is-label-hidden
    :search-source="operator.searchSource ?? fallbackSource"
    :value="tokenValues"
    :size="size"
    :has-clear="hasClear"
    presentation="popover"
    @change="updateTokens" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, ref} from 'vue';
import {useComponentTranslator, useLocale} from '../../../i18n';
import {DateInput, type ISODateString} from '../../DateInput';
import {MultiSelector} from '../../MultiSelector';
import {NumberInput} from '../../NumberInput';
import {
  parseNumberInput,
  resolveNumberInputCommit,
} from '../../NumberInput/NumberInput.numberInputCommit';
import type {OperatorValue} from '../../PowerSearch/PowerSearch.types';
import {Selector} from '../../Selector';
import {TextInput} from '../../TextInput';
import {TimeInput} from '../../TimeInput';
import type {ISOTimeString} from '../../TimeInput/TimeInput.timeParser';
import {Tokenizer} from '../../Tokenizer';
import type {SearchableItem, SearchSource} from '../../Typeahead';
import type {TableFilterValue} from '../Table.types';

const props = defineProps<{
  label: string;
  operator: OperatorValue;
  value: TableFilterValue | null;
  size: 'sm' | 'md';
  hasClear?: boolean;
}>();
const emit = defineEmits<{change: [value: TableFilterValue | null]}>();
const t = useComponentTranslator();
const locale = useLocale();

const allLabel = computed(() => t('@astryx.table.filter.allPlaceholder'));
const stringValue = computed(() => typeof props.value === 'string' ? props.value : '');
const numberValue = computed(() => typeof props.value === 'number' ? props.value : null);
const listValue = computed(() => Array.isArray(props.value) ? props.value : []);
const dateValue = computed(() => stringValue.value ? stringValue.value as ISODateString : undefined);
const timeValue = computed(() => stringValue.value ? stringValue.value as ISOTimeString : undefined);
const enumOptions = computed(() => {
  const operator = props.operator;
  return operator.type === 'enum' || operator.type === 'enum_list'
    ? operator.values.map(({value, label}) => ({value, label}))
    : [];
});

const tokenValues = computed(() => listValue.value.map(id => ({id, label: id})));
const fallbackSource: SearchSource = {
  search: async query => {
    const text = query.trim();
    return text ? [{id: text, label: text}] : [];
  },
  bootstrap: () => [],
};

function updateTokens(items: SearchableItem[]) {
  emit('change', items.length > 0 ? items.map(item => item.id) : null);
}

const editStartValue = ref(numberValue.value);
const numberBounds = computed(() => {
  const operator = props.operator;
  return operator.type === 'integer' || operator.type === 'float'
    ? {min: operator.minValue, max: operator.maxValue, locale: locale.value}
    : {locale: locale.value};
});

function commitNumber(value: number | null) {
  editStartValue.value = value;
  emit('change', value);
}

function previewNumber(event: Event) {
  const input = event.currentTarget as HTMLInputElement;
  const next = parseNumberInput(input.value, numberBounds.value);
  if (next !== null && next !== numberValue.value) emit('change', next);
}

function restoreRejectedNumber(event: FocusEvent | KeyboardEvent) {
  const input = event.currentTarget as HTMLInputElement;
  const decision = resolveNumberInputCommit(input.value, {
    ...numberBounds.value,
    hasClear: props.hasClear ?? false,
  });
  if (decision.type === 'revert' && numberValue.value !== editStartValue.value) {
    emit('change', editStartValue.value);
  }
}
</script>
