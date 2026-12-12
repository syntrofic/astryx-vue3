<template>
  <div
    v-if="isNestedType"
    class="astryx-power-search__edit-popover"
    @keydown.capture="resetEditorSave"
    @keydown="handleKeyDown">
    <div class="astryx-power-search__edit-content">
      <VStack :gap="2">
        <HStack :gap="2">
          <div class="astryx-power-search__edit-field-selector">
            <Selector
              :label="strings.editor.field"
              is-label-hidden
              :options="fieldOptions"
              :value="partialFilter.field"
              :is-disabled="isReadOnly"
              size="md"
              @change="handleFieldChange" />
          </div>
        </HStack>
        <PowerSearchNestedEditor
          :key="partialFilter.field"
          :config="config"
          :partial-filter="partialFilter"
          :operator-options="operatorOptions"
          :max-menu-items="maxMenuItems"
          :timezone-i-d="timezoneID"
          :is-read-only="isReadOnly"
          @operator-change="handleOperatorChange"
          @partial-filter-change="partialFilter = $event" />
      </VStack>
    </div>
    <div class="astryx-power-search__edit-footer">
      <HStack :gap="2" h-align="between">
        <Button
          v-if="!isReadOnly && mode === 'edit'"
          :label="strings.editor.delete"
          variant="ghost"
          size="sm"
          @click="handleDelete" />
        <div v-else />
        <HStack :gap="2">
          <Button
            :label="strings.editor.cancel"
            variant="ghost"
            size="sm"
            @click="onCancel" />
          <Button
            :label="saveButtonLabel"
            variant="primary"
            size="sm"
            :is-disabled="isSaveDisabled"
            @click="handleSave" />
        </HStack>
      </HStack>
    </div>
  </div>

  <div
    v-else
    class="astryx-power-search__edit-popover"
    @keydown.capture="resetEditorSave"
    @keydown="handleKeyDown">
    <div class="astryx-power-search__edit-content">
      <HStack
        :gap="2"
        class="astryx-power-search__edit-row"
        :class="{'astryx-power-search__edit-row--wrapped': hasDateTimeValue}">
        <div class="astryx-power-search__edit-field-selector">
          <Selector
            :label="strings.editor.field"
            is-label-hidden
            :options="fieldOptions"
            :value="partialFilter.field"
            :is-disabled="isReadOnly"
            size="md"
            @change="handleFieldChange" />
        </div>
        <div
          v-if="showOperatorSelector"
          class="astryx-power-search__edit-operator-selector">
          <Selector
            :label="strings.editor.operator"
            is-label-hidden
            :options="operatorOptions"
            :value="partialFilter.operator ?? undefined"
            :is-disabled="isReadOnly"
            size="md"
            @change="handleOperatorChange" />
        </div>
        <div
          v-if="operatorValue && !isEmptyType"
          :key="valueEditorKey"
          ref="valueEditorCellRef"
          class="astryx-power-search__edit-value-editor"
          :class="{'astryx-power-search__edit-value-editor--full': hasDateTimeValue}">
          <PowerSearchValueEditor
            :operator-value="operatorValue"
            :filter-value="partialFilter.value"
            :opening-query="partialFilter.field === filter.field && partialFilter.operator === filter.operator ? openingQuery : undefined"
            :onChange="handleValueChange"
            :onEnter="handleSave"
            :config="config"
            :max-menu-items="maxMenuItems"
            :is-disabled="isReadOnly"
            :timezone-i-d="timezoneID" />
        </div>
      </HStack>
    </div>
    <div v-if="!isEmptyType" class="astryx-power-search__edit-footer">
      <HStack :gap="2" h-align="between">
        <Button
          v-if="!isReadOnly && mode === 'edit'"
          :label="strings.editor.delete"
          variant="ghost"
          size="sm"
          @click="handleDelete" />
        <div v-else />
        <HStack :gap="2">
          <Button
            :label="strings.editor.cancel"
            variant="ghost"
            size="sm"
            @click="onCancel" />
          <Button
            :label="saveButtonLabel"
            variant="primary"
            size="sm"
            :is-disabled="isSaveDisabled"
            @click="handleSave" />
        </HStack>
      </HStack>
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/PowerSearch/PowerSearchEditPopover.tsx（1030 行）

/**
 * @file PowerSearchEditPopover.vue
 * @input InternalConfig / PartialFilter / mode / onSave / onCancel
 * @output 编辑弹层内容：field 选择器 + operator 选择器 + 值编辑器 + 页脚
 * @position PowerSearch 内部组件；PowerSearch.vue 与 PowerSearchFilterEditor 使用。
 *
 * DOM 结构逐条镜像官方：容器（container-type: inline-size）> content(padding 4)
 * > HStack(field/operator/value 三格) + footer(padding 3 / paddingTop 0)。
 *
 * TEMP-PENDING（依赖未移植子系统）：
 */

import {computed, nextTick, onMounted, provide, ref, watch} from 'vue';
import {isImeKeyEvent} from '../../composables/platform';
import {customEditorSaveKey} from './internalConfig';
import {Button} from '../Button';
import {HStack, VStack} from '../Stack';
import {Selector} from '../Selector';
import {usePowerSearchStrings} from './PowerSearch.strings';
import {resolveOperatorLabel} from './resolveOperatorLabel';
import PowerSearchValueEditor from './PowerSearchValueEditor.vue';
import {PowerSearchNestedEditor} from './PowerSearchNestedEditor';
import type {InternalConfig} from './internalConfig';
import type {
  FilterValue,
  OperatorValue,
  PartialFilter,
  PowerSearchFilter,
  PowerSearchOperator,
} from './PowerSearch.types';

defineOptions({name: 'PowerSearchEditPopover', inheritAttrs: true});

const props = withDefaults(
  defineProps<{
    config: InternalConfig;
    filter: PartialFilter;
    openingQuery?: string;
    mode: 'create' | 'edit';
    onSave: (filter: PowerSearchFilter | null) => void;
    onCancel: () => void;
    saveButtonLabel?: string;
    maxMenuItems?: number;
    timezoneID?: string;
    isReadOnly?: boolean;
  }>(),
  {
    saveButtonLabel: undefined,
    maxMenuItems: undefined,
    timezoneID: undefined,
    isReadOnly: false,
  },
);


// 共享 i18n 文案门面（Provider 感知；无 Provider 回退英文）。
const strings = usePowerSearchStrings();

const partialFilter = ref<PartialFilter>({...props.filter});
watch(
  () => props.filter,
  next => {
    partialFilter.value = {...next};
  },
  {deep: true},
);

const currentOperator = computed<PowerSearchOperator | undefined>(() =>
  partialFilter.value.operator
    ? props.config.getOperator(
        partialFilter.value.field,
        partialFilter.value.operator,
      )
    : undefined,
);

const fieldOptions = computed(() =>
  props.config.getVisibleFields().map(field => ({
    value: field.key,
    label: field.label,
  })),
);

const operatorOptions = computed(() => {
  const operators = props.config.getVisibleOperators(partialFilter.value.field);
  return operators.map(operator => ({
    value: operator.key,
    label: resolveOperatorLabel(operator, strings.t),
  }));
});

const operatorValue = computed<OperatorValue | undefined>(
  () => currentOperator.value?.value,
);
const isEmptyType = computed(() => operatorValue.value?.type === 'empty');
const hasDateTimeValue = computed(() =>
  operatorValue.value?.type === 'date_absolute' && operatorValue.value.isDateOnly === false,
);
const isNestedType = computed(() => operatorValue.value?.type === 'nested');
const isSaveDisabled = computed(
  () => !partialFilter.value.operator || !partialFilter.value.value,
);
const showOperatorSelector = computed(
  () => operatorOptions.value.length > 1 || !isEmptyType.value,
);

const saveButtonLabel = computed(
  () => props.saveButtonLabel ?? strings.editor.apply,
);

// 官方 ValueEditorCell：打开/切换 field+operator 后把焦点交给第一个可聚焦控件。
const valueEditorCellRef = ref<HTMLElement | null>(null);
const valueEditorKey = computed(() =>
  `${partialFilter.value.field}\u0000${partialFilter.value.operator ?? ''}`,
);
onMounted(() => {
  void nextTick(() => focusFirstInValueEditor());
});
watch(
  valueEditorKey,
  () => {
    void nextTick(() => focusFirstInValueEditor());
  },
);

function focusFirstInValueEditor(): void {
  const container = valueEditorCellRef.value;
  if (container == null) return;
  const focusable = container.querySelector<HTMLElement>(
    'input:not([disabled]), button:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
  );
  focusable?.focus();
}

// 空 operator 无值可编辑：选择即完成（官方 queueMicrotask(onSave)）。
function saveIfEmptyOperator(
  fieldKey: string,
  operator: PowerSearchOperator | undefined,
): void {
  if (fieldKey && operator?.value.type === 'empty') {
    const filter: PowerSearchFilter = {
      field: fieldKey,
      operator: operator.key,
      value: {type: 'empty'},
    };
    queueMicrotask(() => props.onSave(filter));
  }
}

function handleFieldChange(fieldKey: string | null): void {
  if (fieldKey == null) return;
  const defaultOp = props.config.getDefaultOperator(fieldKey);
  partialFilter.value = {
    field: fieldKey,
    operator: defaultOp?.key,
    value: undefined,
  };
  if (
    fieldKey !== props.filter.field ||
    defaultOp?.key !== props.filter.operator
  ) {
    saveIfEmptyOperator(fieldKey, defaultOp);
  }
}

function handleOperatorChange(operatorKey: string | null): void {
  if (operatorKey == null) return;
  const newOp = props.config.getOperator(
    partialFilter.value.field,
    operatorKey,
  );
  const oldOp = currentOperator.value;
  const keepValue =
    newOp != null && oldOp != null && newOp.value.type === oldOp.value.type;
  partialFilter.value = {
    ...partialFilter.value,
    operator: operatorKey,
    value: keepValue ? partialFilter.value.value : undefined,
  };
  if (operatorKey !== props.filter.operator) {
    saveIfEmptyOperator(partialFilter.value.field, newOp);
  }
}

function handleValueChange(value: FilterValue, shouldSave?: boolean): void {
  partialFilter.value = {...partialFilter.value, value};
  const {field, operator} = partialFilter.value;
  if (shouldSave && field && operator && value) {
    props.onSave({field, operator, value});
  }
}

function handleSave(): void {
  if (
    partialFilter.value.field &&
    partialFilter.value.operator &&
    partialFilter.value.value
  ) {
    props.onSave({
      field: partialFilter.value.field,
      operator: partialFilter.value.operator,
      value: partialFilter.value.value,
    });
  }
}

function handleDelete(): void {
  props.onSave(null);
}

let editorSavedDuringKey = false;
function resetEditorSave(): void {
  editorSavedDuringKey = false;
}
provide(customEditorSaveKey, () => { editorSavedDuringKey = true; });

function handleKeyDown(event: KeyboardEvent): void {
  // IME 合成中的 Enter 不当作保存。
  if (isImeKeyEvent(event)) return;
  // 聚焦按钮自己拥有 Enter（Cancel/Delete）。
  if (
    event.key === 'Enter' &&
    event.target instanceof HTMLButtonElement
  ) {
    return;
  }
  if (event.key === 'Enter' && editorSavedDuringKey) {
    event.preventDefault();
    return;
  }
  if (event.key === 'Enter' && !isSaveDisabled.value && !event.defaultPrevented) {
    event.preventDefault();
    handleSave();
  } else if (event.key === 'Escape' && !event.defaultPrevented) {
    event.preventDefault();
    props.onCancel();
  }
}
</script>

