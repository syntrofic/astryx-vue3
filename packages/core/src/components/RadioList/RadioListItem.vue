<template>
  <Item
    ref="itemEl"
    v-bind="itemAttrs"
    :class="!isDisabled && indicatorScopeClass"
    :interactive-el="rowControl"
    :is-disabled="isDisabled"
    :align="props.align"
    :xstyle="props.xstyle">
    <template #startContent>
      <div
        class="astryx-radio-list-item__wrapper"
        :class="wrapperClass"
        v-bind="circleAttrs"
        @focusin="focusProps.onFocus"
        @focusout="focusProps.onBlur">
        <input
          ref="radioEl"
          v-bind="inputAttrs"
          class="astryx-radio-list-item__input"
          :class="inputClass"
          :style="inputStyle"
          @change="handleChange"
          @click="handleInputClick" />
        <span ref="indicatorSlotEl" class="astryx-radio-list-item__indicator-slot">
          <!--
            官方 `const RadioControl = useIndicator('radio')` 从主题注册表取控制件；
            Vue 版同款（默认解析到 Indicator/RadioIndicator.vue）。
          -->
          <component
            :is="RadioControl"
            :state="isChecked ? 'checked' : 'unchecked'"
            :size="size"
            :is-disabled="isDisabled" />
        </span>
      </div>
      <slot name="start-content"><RenderContent :value="startContent" /></slot>
    </template>
    <template #label>
      <span :id="labelId">
        <slot name="label"><slot><RenderContent :value="label" /></slot></slot>
      </span>
    </template>
    <template v-if="hasDescription" #description>
      <span :id="descriptionId">
        <slot name="description"><RenderContent :value="description" /></slot>
      </span>
    </template>
    <template v-if="hasEndContent" #endContent>
      <slot name="end-content"><RenderContent :value="endContent" /></slot>
    </template>
  </Item>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/RadioList/RadioListItem.tsx（440 行）

/**
 * @file RadioListItem.vue
 * @input props（见 RadioList.types.ts）+ 插槽（default/label、description、start-content、end-content）
 * @output 与官方 SSR 同构的单选项：以 `Item` 组合行布局（官方直接组合 `Item`）：
 *   `div.astryx-item.astryx-radio-list-item`（data-density / data-align / data-size /
 *   data-selected / data-disabled / pressable 标记）→ startContent（radio 圆圈 +
 *   可选 startContent）→ 标签/描述列 → endContent。
 *   原生 `<input type="radio">` 是行内唯一的键盘控件与 tab stop（行点击委托给它）。
 * @position RadioList 的子项；必须位于 RadioList 内（否则抛错，官方同款）。
 *
 * 已接入 `components/Indicator`（官方 `useIndicator('radio')`）：默认 radio visual
 * 与主题 `indicators` 定制面归 Indicator 目录，本文件不再内联指示器 DOM/样式。
 *
 * 行为逐条对齐官方：
 * - 行是放大的点击/触摸目标：非交互区域（标签文本、描述、空白）的点击委托给
 *   radio（Item 的委托模式）；嵌套的 button/a/input 保持自己的行为；整行只有
 *   一个 tab stop（WCAG 4.1.2 / APG radio group）。
 * - 选中/禁用反射为 `data-selected` / `data-disabled`（theme target
 *   `radio-list-item`），行同时带 `data-pressable-container` / `data-astryx-pressable`。
 * - 组禁用 + disabledMessage 时 radio 保持可聚焦（aria-disabled + form=""）；
 *   单项禁用始终用原生 disabled。
 * - `aria-labelledby` 指向可见标签（`aria-label` 覆盖它时必须同时提供）；描述经
 *   `aria-describedby` 连线（Item 发布的描述 id + 组的禁用原因）。
 *
 * `interactiveEl` 的 Vue 映射（见 Item README「已登记偏差」）：
 * 官方 `interactiveRef` 是稳定 RefObject，元素在挂载后可用，因此 SSR 首渲染即
 * 进入委托模式。Vue 的 `interactiveEl` 只接受元素本身，而 radio 在父级渲染时
 * 尚不存在；这里传入一个稳定的「活元素句柄」（Proxy，按需解析到挂载后的 radio），
 * 使首次渲染/SSR 与官方一致，交互在挂载后即时可用。
 * 禁用行的委托点击早退由 Item 的委托路径负责（已补官方
 * `useClickableContainerProxy` 的 `disabled` 守卫）。
 */

import {registerBoxHold} from '../../utils/boxHold';
import {pressBoxProps} from '../../utils/pressBox';
import {
  computed,
  defineComponent,
  h,
  isVNode,
  onMounted,
  ref,
  useAttrs,
  useId,
  useSlots,
  watch,
  type Component,
  type VNodeChild,
} from 'vue';
import {cx, themeProps} from '../../utils';
import {useIndicatorFocusRing} from '../../composables/useIndicatorFocusRing';
import {useHitAreaWatch} from '../../composables/useTouchHitArea';
import {INDICATOR_SCOPE_ATTRIBUTE, indicatorScopeClass} from '../Indicator/indicatorScope';
import {useIndicatorComponent} from '../Indicator/indicatorRegistry';
import {Item} from '../Item';
import {useRadioListContext, useRadioListReasonRef} from './RadioListContext';
import type {RadioListItemProps} from './RadioList.types';

registerBoxHold();

defineOptions({name: 'AstryxRadioListItem', inheritAttrs: false});

const props = withDefaults(defineProps<RadioListItemProps>(), {
  label: undefined,
  ariaLabel: undefined,
  description: undefined,
  isDisabled: false,
  startContent: undefined,
  endContent: undefined,
  align: 'center',
});

const attrs = useAttrs();
const slots = useSlots();
/** 官方 `const RadioControl = useIndicator('radio')`（主题可按名字替换）。 */
const RadioControl = useIndicatorComponent('radio');
const contextRef = useRadioListContext();
const context = computed(() => contextRef?.value ?? null);
const disabledReasonId = useRadioListReasonRef();

if (context.value == null) {
  throw new Error('RadioListItem must be used within an RadioList');
}

const radioEl = ref<HTMLInputElement | null>(null);
/** 官方 `indicatorRef`：焦点环画在指示器自身元素上（形状由它决定）。 */
const indicatorSlotEl = ref<HTMLElement | null>(null);

const id = useId();
const labelId = useId();
const descriptionId = useId();

const size = computed(() => context.value?.size ?? 'md');
const isItemDisabled = computed(() => props.isDisabled);
const isDisabled = computed(() => (context.value?.isDisabled ?? false) || isItemDisabled.value);
/** 官方 `useTouchHitArea(!isDisabled)`：禁用项不接受轻点，不给命中带。 */
const hasHitArea = computed(() => !isDisabled.value);
/**
 * 官方 `useIndicatorFocusRing(indicatorRef, isDisabled)`：native input 视觉隐藏，
 * 焦点环必须画在形状正确的指示器上；禁用时跳过。
 */
const {focusProps} = useIndicatorFocusRing(
  indicatorSlotEl,
  () => isDisabled.value,
);
const keepsFocusableForMessage = computed(
  () => (context.value?.hasDisabledMessage ?? false) && !isItemDisabled.value,
);
const isChecked = computed(() => context.value?.value === props.value);

/** 官方 isRenderable：null / undefined / false / '' 不渲染。 */
function isRenderable(node: unknown): boolean {
  return node != null && typeof node !== 'boolean' && node !== '';
}
const RenderContent = defineComponent({
  props: ['value'],
  setup: props => () => {
    const value = props.value;
    if (typeof value === 'function' ||
        (value != null && typeof value === 'object' && !Array.isArray(value) && !isVNode(value))) {
      return h(value as Component);
    }
    return value as VNodeChild;
  },
});

const hasDescription = computed(
  () => slots.description != null || isRenderable(props.description),
);
const hasEndContent = computed(
  () => slots['end-content'] != null || isRenderable(props.endContent),
);
const startContent = computed(() =>
  isRenderable(props.startContent) ? props.startContent : null,
);
const endContent = computed(() =>
  isRenderable(props.endContent) ? props.endContent : null,
);
const ariaLabel = computed(
  () =>
    props.ariaLabel ??
    (typeof attrs['aria-label'] === 'string' ? attrs['aria-label'] : undefined),
);

// ---------------------------------------------------------------------------
// 事件：radio change 上报组（行点击由 Item 委托为 radio 的原生点击）
// ---------------------------------------------------------------------------
function handleChange(): void {
  if (isDisabled.value) return;
  context.value?.onChange(props.value);
}

/**
 * 委托点击（Item 合成的 click）不会经过浏览器 mousedown 的聚焦步骤，
 * 对非可信事件显式 focus，保持行点击后键盘落点（真实点击由原生 mousedown 聚焦）。
 */
function handleInputClick(event: MouseEvent): void {
  if (!event.isTrusted) {
    (event.currentTarget as HTMLElement | null)?.focus();
  }
}

/**
 * 官方 `interactiveRef` 的 Vue 等价物：稳定句柄在首次渲染前就存在，元素按需
 * 解析（Item 的 `interactiveEl` 只接受元素，见文件头说明）。
 * 禁用早退由 Item 的委托路径负责（官方 `useClickableContainerProxy` 的
 * `disabled` 守卫已补到 Item），句柄只做按需解析。
 */
function createLiveControl(resolve: () => HTMLElement | null): HTMLElement {
  return new Proxy({} as HTMLElement, {
    get(_target, property) {
      const el = resolve();
      if (el == null) {
        if (typeof property === 'symbol') return undefined;
        return property === 'dispatchEvent' ? () => false : () => undefined;
      }
      const value = Reflect.get(el, property);
      return typeof value === 'function' ? value.bind(el) : value;
    },
  });
}

const rowControl = createLiveControl(() => radioEl.value);

// ---------------------------------------------------------------------------
// 根元素属性：`themeProps('radio-list-item')` 反射 + 调用方 attrs
// ---------------------------------------------------------------------------
const itemAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    // 控件自身的可访问名/点击：官方把它们挂在 radio input 上
    if (key === 'aria-label' || key === 'onClick') continue;
    out[key] = value;
  }
  const {class: _themeClass, ...themeData} = themeProps('radio-list-item', {
    size: size.value,
    selected: isChecked.value ? 'selected' : null,
    disabled: isDisabled.value ? 'disabled' : null,
  });
  Object.assign(out, themeData);
  if (props.style != null) out.style = props.style;
  out.class = cx(
    'astryx-radio-list-item',
    hasHitArea.value && 'astryx-radio-list-item--hit-area',
    isDisabled.value && 'astryx-radio-list-item--disabled',
    props.className,
    attrs.class as string | undefined,
  );
  return out;
});

const wrapperClass = computed(() =>
  cx(!isDisabled.value && 'astryx-radio-list-item__wrapper--press-overlay'),
);
const circleAttrs = computed<Record<string, unknown>>(() =>
  isDisabled.value ? {} : pressBoxProps,
);

const inputAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  out['id'] = id;
  out['type'] = 'radio';
  out['name'] = context.value?.name;
  out['value'] = props.value;
  out['checked'] = isChecked.value;
  if (isDisabled.value) {
    if (keepsFocusableForMessage.value) out['aria-disabled'] = 'true';
    else out['disabled'] = true;
  }
  if (keepsFocusableForMessage.value) out['form'] = '';
  if (context.value?.isRequired) out['required'] = true;
  if (context.value?.isRequired) {
    out['aria-invalid'] = context.value?.status?.type === 'error' ? 'true' : 'false';
  }
  out['aria-label'] = ariaLabel.value;
  if (ariaLabel.value == null) out['aria-labelledby'] = labelId;
  const describedBy: string[] = [];
  if (hasDescription.value) describedBy.push(descriptionId);
  const reason = disabledReasonId.value;
  if (reason != null) describedBy.push(reason);
  if (describedBy.length > 0) out['aria-describedby'] = describedBy.join(' ');
  const onClick = props.onClick;
  if (!isDisabled.value && onClick != null) out['onClick'] = onClick;
  return out;
});
const inputStyle = computed<Record<string, string>>(() => ({
  '--astryx-radio-list-item-transform': 'translate(-50%, -50%)',
}));
const inputClass = computed(() =>
  cx(
    `astryx-radio-list-item__input--${size.value}`,
    isDisabled.value && 'astryx-radio-list-item__input--disabled',
  ),
);

// ---------------------------------------------------------------------------
// 宿主 → indicator 的 hover 通道（官方 `indicatorScope` StyleX marker）
// ---------------------------------------------------------------------------
/**
 * 官方把 `indicatorScope` 展开到 Item 行根上（SSR 里是一个被 parity:dom 归一化
 * 丢弃的 marker 类）；Vue 版 marker 是私有 data 属性，写进 SSR 会与官方 DOM 差
 * 一个属性，因此只在客户端挂载后补标记：交互后 hover 染色由 indicator 的
 * `[data-astryx-indicator-scope]:hover` 规则驱动，禁用时不打标记（官方同款）。
 */
const itemEl = ref<{el?: HTMLDivElement} | null>(null);
defineExpose({el: computed(() => itemEl.value?.el ?? null)});
// 官方 `useTouchHitArea(!isDisabled)` 合并进 Item 的 ref：粗指针下整行是不见
// 的命中带（::after），insets 写到行根上；行根（Item）已 position: relative。
useHitAreaWatch(() => itemEl.value?.el ?? null, hasHitArea);
function syncIndicatorScope(): void {
  const el = itemEl.value?.el;
  if (el == null) return;
  if (isDisabled.value) el.removeAttribute(INDICATOR_SCOPE_ATTRIBUTE);
  else el.setAttribute(INDICATOR_SCOPE_ATTRIBUTE, '');
}
onMounted(syncIndicatorScope);
watch(isDisabled, syncIndicatorScope, {flush: 'post'});
</script>
