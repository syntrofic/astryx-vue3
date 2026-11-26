<template>
  <Item
    ref="rowRef"
    v-bind="itemAttrs"
    as="li"
    :density="density"
    :align="props.align"
    :is-disabled="effectiveDisabled"
    :interactive-el="rowControl"
    :xstyle="props.xstyle"
    :label="isRichLabel ? undefined : props.label"
    :description="hasDescriptionSlot ? undefined : props.description"
    :end-content="endContentProp">
    <template #startContent>
      <DescribedCheckboxInput
        ref="checkboxRef"
        :label="checkboxLabel"
        :labelledby="namesFromVisibleLabel ? labelId : undefined"
        :value="resolvedChecked"
        :is-disabled="effectiveDisabled"
        :is-read-only="effectiveReadOnly"
        :is-loading="isBusy"
        :size="checkboxSize"
        :on-toggle="handleToggle"
        :on-control-click="handleControlClick" />
    </template>
    <template v-if="isRichLabel" #label>
      <span v-if="namesFromVisibleLabel" :id="labelId">
        <slot><RichLabel /></slot>
      </span>
      <slot v-else><RichLabel /></slot>
    </template>
    <template v-if="hasDescriptionSlot" #description>
      <slot name="description" />
    </template>
    <template v-if="hasEndContentSlot" #endContent>
      <slot name="end-content" />
    </template>
  </Item>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CheckboxList/CheckboxListItem.tsx（411 行）

/**
 * @file CheckboxListItem.vue
 * @input props（见 CheckboxList.types.ts）+ 插槽（default/description/end-content）
 * @output 与官方 SSR 同构的复选行：以 `Item` 组合行布局（官方为
 *   `ListItem` → `Item`，见 Item README「复用清单」）：
 *   `li.astryx-item.astryx-list-item`（data-density / data-align / data-selected /
 *   data-disabled / 委托行的 pressable 标记）→ startContent（CheckboxInput）→
 *   标签/描述列 → endContent。本组件不再内联行的 DOM 与行布局样式。
 * @position CheckboxList 的子项；也可在 List / standalone 场景单独使用。
 *
 * 行为逐条对齐官方：
 * - collection 模式（父级提供 value 数组）：勾选态来自 `value.includes(value)`；
 *   缺 `value` 时抛错（官方同款）。standalone 模式用 `isChecked` / `onCheck`。
 * - 整行是放大的点击目标：Item 的委托模式（`interactiveEl`）把非交互区域的
 *   点击委托给 checkbox（行内只有一个 tab stop）；嵌套的 button/a/input 保持
 *   自己的行为；只读行的 checkbox 点击 stopPropagation 避免「委托回自身」死循环。
 * - 禁用 / 只读 / loading 逐项合并父级与单项状态；loading 时 checkbox 内显示
 *   Spinner 并阻止切换。
 * - 必填组：`requiredGroup` 负责把原生 `required` 落在无勾选时的首个可用框上
 *   （挂载时注册、状态变化时更新、卸载时注销）。
 * - 行的可见描述由 Item 渲染并发布 id；复选框通过 `useItemDescription()` 读取
 *   （官方 `DescribedCheckboxInput` 的 `ItemDescriptionContext` 语义）。
 *
 * `interactiveEl` 的 Vue 映射（见 Item README「已登记偏差」）：
 * 官方 `interactiveRef` 是稳定 RefObject，元素在挂载后可用，因此 SSR 首渲染即
 * 进入委托模式。Vue 的 `interactiveEl` 只接受元素本身，而控件在父级渲染时尚不
 * 存在；这里传入一个稳定的「活元素句柄」（Proxy，按需解析到挂载后的 checkbox），
 * 使首次渲染/SSR 与官方一致，交互在挂载后即时可用。
 * 句柄吞掉禁用行上的合成点击：官方 `useClickableContainerProxy` 有 `disabled`
 * 早退，Vue Item 的委托路径尚未移植该守卫（TEMP-PENDING Item）。
 */

import {
  computed,
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  useAttrs,
  useId,
  useSlots,
  useTemplateRef,
  watch,
  type PropType,
  type VNodeChild,
} from 'vue';
import {cx} from '../../utils';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/CheckboxList/CheckboxListItem.generated';
import {CheckboxInput} from '../CheckboxInput';
import {CheckboxRowPressContext} from '../CheckboxInput/CheckboxRowPressContext';
import type {CheckboxInputValue} from '../CheckboxInput';
import {Item, useItemDescription} from '../Item';
import {
  useCheckboxListContext,
  useCheckboxListListContext,
} from './CheckboxListContext';
import type {CheckboxListItemProps} from './CheckboxList.types';

const ERROR_STATUS = {type: 'error' as const};

defineOptions({name: 'AstryxCheckboxListItem', inheritAttrs: false});

const props = withDefaults(defineProps<CheckboxListItemProps>(), {
  label: undefined,
  ariaLabel: undefined,
  description: undefined,
  endContent: undefined,
  isDisabled: false,
  isLoading: false,
  isChecked: undefined,
  onCheck: undefined,
  align: 'center',
});

const attrs = useAttrs();
const slots = useSlots();
const listContextRef = useCheckboxListContext();
const listContext = computed(() => listContextRef?.value ?? null);
const listCtxRef = useCheckboxListListContext();
const listCtx = computed(() => listCtxRef?.value ?? null);

watch(() => [listContext.value?.value, props.value] as const, ([selection, value]) => {
  if (selection !== undefined && value === undefined) {
    throw new Error(
      'CheckboxListItem requires a `value` prop when used inside CheckboxList with a value array.',
    );
  }
}, {immediate: true});

registerEnglishFallback(english);
const t = useComponentTranslator();
const rowRef = useTemplateRef<{el: HTMLLIElement | null}>('rowRef');
defineExpose({el: computed(() => rowRef.value?.el ?? null)});

const labelId = useId();
const registrationKey = Symbol('checkbox-list-item');
let unregister: (() => void) | null = null;

// ---------------------------------------------------------------------------
// 内容判定（官方 isRenderable：null/undefined/boolean/'' 视为空）
// ---------------------------------------------------------------------------
function isRenderable(node: unknown): boolean {
  return node != null && typeof node !== 'boolean' && node !== '';
}
const hasDescription = computed(
  () => slots.description != null || isRenderable(props.description),
);
const hasEndContent = computed(
  () => slots['end-content'] != null || isRenderable(props.endContent),
);

// ---------------------------------------------------------------------------
// 可访问名（官方 CheckboxListItem：字符串 label 直接命名，富标签用 aria-labelledby）
// ---------------------------------------------------------------------------
const RichLabel = defineComponent({setup: () => () => props.label});
const isRichLabel = computed(() => slots.default != null || typeof props.label !== 'string');
const namesFromVisibleLabel = computed(
  () => isRichLabel.value && props.ariaLabel == null,
);
const checkboxLabel = computed(
  () =>
    props.ariaLabel ?? (isRichLabel.value ? t('@astryx.checkboxList.item.checkbox') : props.label as string),
);

// ---------------------------------------------------------------------------
// 组状态合并（官方 L257-L316）
// ---------------------------------------------------------------------------
const density = computed(() => listCtx.value?.density ?? 'balanced');
const checkboxSize = computed(() => (density.value === 'compact' ? 'sm' : 'md'));
const effectiveDisabled = computed(
  () => (listContext.value?.isDisabled ?? false) || props.isDisabled,
);
const effectiveReadOnly = computed(() => listContext.value?.isReadOnly ?? false);
const isBusy = computed(
  () =>
    props.isLoading ||
    (props.value !== undefined &&
      (listContext.value?.loadingValues?.includes(props.value) ?? false)),
);

const resolvedChecked = computed<CheckboxInputValue>(() => {
  if (listContext.value?.value !== undefined && props.value !== undefined) {
    return listContext.value.value.includes(props.value);
  }
  return props.isChecked ?? false;
});

const isInteractive = computed(
  () => !effectiveReadOnly.value && (listContext.value != null || props.onCheck != null),
);
const hasOnClick = computed(() => props.onClick != null);
const hasRowInteraction = computed(
  () => isInteractive.value || hasOnClick.value,
);
const rowOwnsPress = computed(
  () => hasRowInteraction.value && !effectiveDisabled.value,
);
// Only the row's own checkbox: a checkbox placed in the row's content
// keeps its own press（官方 `CheckboxRowPressContext value={rowOwnsPress}`，
// 由插槽内容归属的消费者组件树天然隔离）。
provide(CheckboxRowPressContext, rowOwnsPress);
const isCheckedRow = computed(
  () =>
    resolvedChecked.value === true &&
    !effectiveDisabled.value &&
    !effectiveReadOnly.value,
);
const isBoxChecked = computed(() => resolvedChecked.value === true);
const isBoxEnabled = computed(
  () => !effectiveDisabled.value && !effectiveReadOnly.value,
);

// ---------------------------------------------------------------------------
// 必填组（官方 requiredGroup：原生 required 落在无勾选时的首个可用框）
// ---------------------------------------------------------------------------
const requiredGroup = computed(() => listContext.value?.requiredGroup);
const requiresNative = computed(
  () => requiredGroup.value?.target() === registrationKey,
);

const checkboxRef = shallowRef<{el?: HTMLInputElement | null} | null>(null);

function resolveCheckboxEl(): HTMLElement | null {
  return checkboxRef.value?.el ?? null;
}

function syncRequired(): void {
  const input = checkboxRef.value?.el;
  if (input != null) input.required = requiresNative.value;
}
onMounted(() => {
  const group = requiredGroup.value;
  if (group != null) {
    unregister = group.register(registrationKey, {
      isChecked: isBoxChecked.value,
      isEnabled: isBoxEnabled.value,
    });
  }
  syncRequired();
});
onBeforeUnmount(() => {
  unregister?.();
  unregister = null;
});
watch([isBoxChecked, isBoxEnabled], ([checked, enabled]) => {
  requiredGroup.value?.update(registrationKey, {
    isChecked: checked,
    isEnabled: enabled,
  });
});
watch(requiresNative, syncRequired);

// ---------------------------------------------------------------------------
// 交互（官方 L329-L351 / L313-L327）
// ---------------------------------------------------------------------------
function handleToggle(): void {
  if (effectiveDisabled.value || effectiveReadOnly.value || isBusy.value) return;
  if (listContext.value?.value !== undefined && props.value !== undefined) {
    const current = listContext.value.value;
    const currentlyChecked = current.includes(props.value);
    const next = currentlyChecked
      ? current.filter(value => value !== props.value)
      : [...current, props.value];
    listContext.value.onChange?.(next, props.value);
    return;
  }
  props.onCheck?.(resolvedChecked.value !== true);
}

const callerOnClick = computed(() => {
  const onClick = props.onClick;
  if (effectiveReadOnly.value && onClick != null) {
    return (event: MouseEvent) => {
      onClick(event);
      event.stopPropagation();
    };
  }
  return onClick;
});

/**
 * 控件自身的 click：委托点击（Item 合成的 click）不会经过浏览器 mousedown
 * 的聚焦步骤，这里对非可信事件显式 focus，保持行点击后键盘落点；同时把调用方
 * `onClick` 随控件触发（官方把它挂在 CheckboxInput 上）。
 */
function handleControlClick(event: MouseEvent): void {
  if (!event.isTrusted) {
    (event.currentTarget as HTMLElement | null)?.focus();
  }
  callerOnClick.value?.(event);
}

/**
 * 官方 `interactiveRef` 的 Vue 等价物：稳定句柄在首次渲染前就存在，元素按需
 * 解析（Item 的 `interactiveEl` 只接受元素，见文件头说明）。
 * 禁用时吞掉委托的合成点击 —— 官方 `useClickableContainerProxy` 的
 * `disabled` 早退在 Vue Item 里尚未移植（TEMP-PENDING Item）。
 */
function createLiveControl(
  resolve: () => HTMLElement | null,
  isDisabled: () => boolean,
): HTMLElement {
  return new Proxy({} as HTMLElement, {
    get(_target, property) {
      const el = resolve();
      if (el == null) {
        if (typeof property === 'symbol') return undefined;
        return property === 'dispatchEvent' ? () => false : () => undefined;
      }
      if (property === 'dispatchEvent') {
        return (event: Event): boolean =>
          isDisabled() ? false : el.dispatchEvent(event);
      }
      const value = Reflect.get(el, property);
      return typeof value === 'function' ? value.bind(el) : value;
    },
  });
}

/** 委托行的控件句柄；行无交互（standalone + 无 onClick/onCheck）时为 null。 */
const rowControl = computed<HTMLElement | null>(() =>
  hasRowInteraction.value
    ? createLiveControl(resolveCheckboxEl, () => effectiveDisabled.value)
    : null,
);

// ---------------------------------------------------------------------------
// 根元素属性：行身份/主题反射 + 调用方 attrs（class 合并内部修饰类）
// ---------------------------------------------------------------------------
const itemAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    // onClick 落在 checkbox 上（官方：行代理点击，消费者 onClick 随控件触发）
    if (key === 'onClick' || key === 'aria-label') continue;
    out[key] = value;
  }
  if (props.style != null) out.style = props.style;
  out.class = cx(
    'astryx-list-item',
    isCheckedRow.value && 'astryx-checkbox-list-item--selected',
    props.className,
    attrs.class as string | undefined,
  );
  // 官方 `themeDataAttributes({selected})` 展开在 ListItem props 上：
  // Item 不认识 selected 状态（不由此派生 aria-current），只落 data-*。
  if (isCheckedRow.value) out['data-selected'] = 'selected';
  if (isBusy.value) out['aria-busy'] = 'true';
  return out;
});

const hasDescriptionSlot = computed(() => slots.description != null);
const hasEndContentSlot = computed(() => slots['end-content'] != null);
/** 非插槽的 endContent 走 Item 的 prop（任何 VNodeChild 内容）。 */
const endContentProp = computed<VNodeChild>(() =>
  hasEndContentSlot.value || !isRenderable(props.endContent)
    ? undefined
    : (props.endContent as VNodeChild),
);

// ---------------------------------------------------------------------------
// Item 插槽里的复选框：读取 Item 发布的描述 id（官方 DescribedCheckboxInput）
// ---------------------------------------------------------------------------
const DescribedCheckboxInput = defineComponent({
  name: 'AstryxCheckboxListItemControl',
  props: {
    label: {type: String, default: ''},
    labelledby: {type: String, default: undefined},
    value: {
      type: [Boolean, String] as PropType<CheckboxInputValue>,
      default: false,
    },
    isDisabled: {type: Boolean, default: false},
    isReadOnly: {type: Boolean, default: false},
    isLoading: {type: Boolean, default: false},
    size: {type: String as PropType<'sm' | 'md'>, default: 'md'},
    onToggle: {
      type: Function as PropType<(checked: boolean) => void>,
      default: undefined,
    },
    onControlClick: {
      type: Function as PropType<(event: MouseEvent) => void>,
      default: undefined,
    },
  },
  setup(childProps, {expose}) {
    // 官方 `DescribedCheckboxInput`：描述 id 与整组禁用原因一起作为
    // `aria-describedby`；状态无消息（只置 aria-invalid）。
    const itemDescription = useItemDescription();
    const checkboxListContext = useCheckboxListContext();
    const inputRef = shallowRef<{el?: HTMLInputElement | null} | null>(null);
    const describedBy = computed(() => {
      const ids: string[] = [];
      if (itemDescription.value != null) ids.push(itemDescription.value);
      const disabledMessageID =
        checkboxListContext?.value?.disabledMessageID;
      if (disabledMessageID != null) ids.push(disabledMessageID);
      return ids.length > 0 ? ids.join(' ') : undefined;
    });
    expose({el: computed(() => inputRef.value?.el ?? null)});
    return () =>
      h(CheckboxInput, {
        ref: (instance: unknown) => {
          inputRef.value = instance as {el?: HTMLInputElement | null} | null;
        },
        label: childProps.label,
        'aria-labelledby': childProps.labelledby,
        'aria-describedby': describedBy.value,
        value: childProps.value,
        isLabelHidden: true,
        isDisabled: childProps.isDisabled,
        isReadOnly: childProps.isReadOnly,
        isLoading: childProps.isLoading,
        size: childProps.size,
        status: checkboxListContext?.value?.isInvalid
          ? ERROR_STATUS
          : undefined,
        onChange: (checked: boolean) => childProps.onToggle?.(checked),
        onClick: childProps.onControlClick,
      });
  },
});
</script>

<style>
@layer astryx-base {
  /* CheckboxListItem.tsx styles.selected —— 行根上的选中底色（选中态只在可用时）。
     行布局由 Item 提供；本目录不再内联 Item 的 flex/密度声明。 */
  .astryx-checkbox-list-item--selected {
    background-color: var(--color-accent-muted);
  }
}
</style>
