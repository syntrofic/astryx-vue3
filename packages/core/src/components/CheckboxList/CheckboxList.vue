<template>
  <Field
    v-bind="fieldBindings"
    :class="['astryx-checkbox-list', container.className, attrs.class]"
    :style="container.style">
    <div ref="groupEl" role="group" v-bind="groupAttrs">
      <ul
        role="list"
        class="astryx-list"
        :data-density="density"
        data-list-style="none">
        <slot><ListContent /></slot>
      </ul>
    </div>
    <Tooltip
      v-if="showsDisabledMessage"
      :id="disabledMessageId"
      :anchor="groupEl"
      :content="disabledMessage"
      focus-trigger="always"
      placement="above" />
  </Field>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CheckboxList/CheckboxList.tsx（371 行）

/**
 * @file CheckboxList.vue
 * @input props（见 CheckboxList.types.ts）+ 默认插槽（CheckboxListItem 列表）
 * @output 与官方 SSR 同构的复选组：根 `.astryx-field.astryx-checkbox-list`（Field
 *   等价标记 + themeProps('checkbox-list')）→ 组标签 span → `role="group"`
 *   容器 → `ul.astryx-list[data-density][data-list-style="none"]`；
 *   `status.message` 时追加 FieldStatus（detached）。
 * @position 复选组；collection 状态经 provide/inject 传给 CheckboxListItem。
 *
 * 行为逐条对齐官方：
 * - `value` 数组提供即 collection 模式（子项不传 isChecked，勾选态来自数组）；
 *   未提供时 standalone（子项用 isChecked/onCheck）。
 * - `changeAction`：pending 的值记入 `loadingValues`，对应项 checkbox 内显示
 *   Spinner 并阻止重试，其余项仍可交互。
 * - `isRequired`：用 RequiredGroup 把原生 `required` 落在「无勾选时首个可用
 *   checkbox」上（浏览器据此阻止提交并聚焦该框）；有勾选时全部撤下。
 * - `aria-labelledby` = 组标签 id（+调用方 ariaLabelledby）；`aria-describedby`
 *   顺序：调用方 → 描述 → 状态消息；`aria-disabled` = 整组禁用或调用方值。
 *
 * 依赖组件：`Field`（`../Field`，与官方一致复用）承担标签/描述/状态/宽度；
 * `FieldStatus` 由 Field 内部渲染。
 *
 * 行（`CheckboxListItem`）已改为组合 `Item`（官方 `ListItem` → `Item`），行布局
 * 与交互样式由 Item 提供；本目录只保留 `CheckboxListItem.tsx` 的 `selected` 声明。
 *
 * TEMP-PENDING（详见 docs/parity/CheckboxList.md）：
 * - `List`（Tier 4）未移植：内联官方等价标记 `ul.astryx-list`；List 的容器/密度/
 *   分隔线样式待 List 落地后复用。
 */

import {computed, defineComponent, getCurrentInstance, ref, useAttrs, useId} from 'vue';
import {Tooltip} from '../Tooltip';
import {toStyle, type XStyle} from '../../utils';
import {Field, useFieldInputStyling} from '../Field';
import {
  createRequiredGroup,
  provideCheckboxListContext,
  provideCheckboxListListContext,
  type CheckboxListContextValue,
} from './CheckboxListContext';
import type {CheckboxListProps} from './CheckboxList.types';

const EMPTY_ARRAY: string[] = [];

defineOptions({name: 'AstryxCheckboxList', inheritAttrs: false});

const props = withDefaults(defineProps<CheckboxListProps>(), {
  isLabelHidden: false,
  isOptional: false,
  isRequired: false,
  density: 'balanced',
  hasDividers: false,
  isDisabled: false,
  isReadOnly: false,
  value: undefined,
  defaultValue: undefined,
});

const emit = defineEmits<{
  /** 官方 `onChange(values)` 的事件形态。 */
  change: [values: string[]];
  /** `v-model:value` 支持（collection 模式）。 */
  'update:value': [values: string[]];
}>();

const attrs = useAttrs();
const {container} = useFieldInputStyling('CheckboxList', props, {
  get containerXstyle() { return props.containerXstyle; },
  get containerClassName() { return props.containerClassName; },
  get containerStyle() { return props.containerStyle; },
});
const instance = getCurrentInstance();
const ListContent = defineComponent({setup: () => () => props.children});

const labelId = useId();
const disabledMessageId = useId();
const groupEl = ref<HTMLDivElement | null>(null);
defineExpose({el: groupEl});
const descriptionId = useId();
const statusMessageId = useId();
const hasDefaultValue = props.defaultValue !== undefined;
const internalValue = ref<string[]>(props.defaultValue ?? EMPTY_ARRAY);
const isControlled = computed(() => props.value !== undefined);
const hasCollectionValue = computed(() => isControlled.value || hasDefaultValue);
const currentValue = computed(() => props.value ?? internalValue.value);

const optimisticValue = ref<string[] | null>(null);
const loadingValues = ref<string[]>([]);
const effectiveValue = computed(() => optimisticValue.value ?? currentValue.value);
let pendingActions = 0;

function handleChange(next: string[], toggledValue?: string): void {
  if (!isControlled.value) internalValue.value = next;
  emit('update:value', next);
  emit('change', next);

  const action = props.changeAction;
  if (action == null) return;
  pendingActions++;
  optimisticValue.value = next;
  if (toggledValue !== undefined && !loadingValues.value.includes(toggledValue)) {
    loadingValues.value = [...loadingValues.value, toggledValue];
  }
  void settleChange(next, action);
}

async function settleChange(next: string[], action: NonNullable<CheckboxListProps['changeAction']>) {
  try {
    await action(next);
  } catch (error) {
    const handler = instance?.appContext.config.errorHandler;
    if (handler) handler(error, instance?.proxy ?? null, 'CheckboxList changeAction');
    else console.error(error);
  } finally {
    pendingActions--;
    if (pendingActions === 0) {
      optimisticValue.value = null;
      loadingValues.value = [];
    }
  }
}

const requiredGroup = computed(() => (props.isRequired ? requiredGroupState : undefined));
const requiredGroupState = createRequiredGroup();

const showsDisabledMessage = computed(
  () => props.isDisabled && !!props.disabledMessage,
);

provideCheckboxListContext(
  computed<CheckboxListContextValue>(() => ({
    value: hasCollectionValue.value ? effectiveValue.value : undefined,
    onChange: hasCollectionValue.value ? handleChange : undefined,
    isDisabled: props.isDisabled,
    hasDisabledMessage: showsDisabledMessage.value,
    disabledMessageID: showsDisabledMessage.value ? disabledMessageId : undefined,
    isReadOnly: props.isReadOnly,
    isInvalid: props.status?.type === 'error',
    loadingValues: loadingValues.value,
    requiredGroup: requiredGroup.value,
  })),
);
provideCheckboxListListContext(
  computed(() => ({
    density: props.density,
    hasDividers: props.hasDividers,
    listStyle: 'none',
  })),
);

// ---------------------------------------------------------------------------
// Field（官方复用）绑定：标签/描述/状态/宽度/容器样式
// ---------------------------------------------------------------------------
const inputId = useId();

const fieldBindings = computed(() => ({
  label: props.label,
  isLabelHidden: props.isLabelHidden,
  description: props.description,
  inputID: inputId,
  labelID: labelId,
  isGroupLabel: true,
  descriptionID: props.description ? descriptionId : undefined,
  isOptional: props.isOptional,
  isRequired: props.isRequired,
  isDisabled: props.isDisabled,
  status: props.status
    ? {
        type: props.status.type,
        message: props.status.message,
        messageID: props.status.message ? statusMessageId : undefined,
      }
    : undefined,
  statusVariant: 'detached' as const,
  width: props.width,
  xstyle: container.value.xstyle,
}));

const groupAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  const callerLabelledBy = props.ariaLabelledby ?? attrs['aria-labelledby'];
  const labelledBy = [labelId];
  if (typeof callerLabelledBy === 'string' && callerLabelledBy !== '') {
    labelledBy.push(callerLabelledBy);
  }
  out['aria-labelledby'] = labelledBy.join(' ');
  const describedBy: string[] = [];
  const callerDescribedBy = attrs['aria-describedby'];
  if (typeof callerDescribedBy === 'string' && callerDescribedBy !== '') {
    describedBy.push(callerDescribedBy);
  }
  if (props.description) describedBy.push(descriptionId);
  if (props.status?.message) describedBy.push(statusMessageId);
  if (showsDisabledMessage.value) describedBy.push(disabledMessageId);
  if (describedBy.length > 0) out['aria-describedby'] = describedBy.join(' ');
  out['aria-disabled'] = props.isDisabled ? 'true' : attrs['aria-disabled'];
  const style = toStyle(props.controlXstyle as XStyle, props.controlStyle);
  if (style != null) out['style'] = style;
  if (props.controlClassName != null) out['class'] = props.controlClassName;
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class' || key === 'style') continue;
    if (key === 'aria-labelledby' || key === 'aria-describedby') continue;
    if (key === 'aria-disabled') continue;
    if (key === 'onChange' || key === 'onUpdate:value') continue;
    out[key] = value;
  }
  return out;
});
</script>

<style>
@layer astryx-base {
  /* 行布局/选中态样式由 Item 与 CheckboxListItem 各自的 <style> 提供；
     本文件只负责 CheckboxList 的字段/列表容器（Field + ul.astryx-list）。 */
}
</style>
