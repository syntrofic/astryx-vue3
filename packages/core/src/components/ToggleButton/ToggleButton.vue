<template>
  <Button
    ref="buttonRef"
    v-bind="mergeProps(callerAttrs(), theme)"
    :label="label"
    variant="ghost"
    :size="size"
    :elevation="elevation"
    :is-disabled="isDisabled"
    :is-loading="isLoading || pendingTransitions > 0"
    is-interruptible
    :is-icon-only="isIconOnly"
    :icon="slots.icon ? undefined : resolvedIcon"
    :tooltip="tooltip"
    :xstyle="xstyle"
    :class="className"
    :aria-pressed="isPressed"
    :onClick="handleClick"
    :click-action="clickAction">
    <template v-if="slots.icon" #icon>
      <slot name="icon" />
    </template>
    <template v-if="!isIconOnly" #default>
      <span class="astryx-toggle-button__label">
        <span
          class="astryx-toggle-button__visible"
          :class="{'astryx-toggle-button__visible--pressed': isPressed}">
          <slot><LabelContent /></slot>
        </span>
        <span class="astryx-toggle-button__width-reservation" aria-hidden="true">
          <slot><LabelContent /></slot>
        </span>
      </span>
    </template>
  </Button>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ToggleButton/ToggleButton.tsx（427 行）

/**
 * @file ToggleButton.vue
 * @input props: label / isPressed / onPressedChange / pressedChangeAction /
 *   size / elevation / isDisabled / isLoading / icon / isIconOnly / pressedIcon /
 *   children / tooltip / value / onClick / xstyle；slots: default、icon
 * @output Button(ghost) 上的受控 toggle：稳定类名 `.astryx-toggle-button`
 *   （与 `.astryx-button` 并存）+ data-is-pressed / data-elevation /
 *   data-grouped + aria-pressed；按压时字体加粗并预留宽度；按下图标切换。
 * @position 独立使用（isPressed + onPressedChange）或作为 ToggleButtonGroup 成员
 *   （由组通过 context 控制 value 选中）。
 *
 * 行为逐条对齐官方：
 * - 点击顺序：调用方 onClick 先跑 → 组模式交给 group.toggle 并 preventDefault；
 *   独立模式在调用方未 preventDefault 时调用 onPressedChange；
 * - pressedChangeAction 经 Button 的 clickAction 通道执行（异步期间 loading），
 *   组内成员忽略它；
 * - 乐观状态：useOptimistic 的 Vue 近似（本地 optimistic ref，action 结算后交还
 *   受控值）；
 * - 组内 disabled：组禁用 **或** 自身禁用（官方 `||`，不是 `??`）。
 *
 * 已登记偏差（详见 docs/parity/ToggleButton.md）：
 * - `useOptimistic` → 本地 optimistic ref（语义近似）；
 * - 官方以 StyleX xstyle 叠加按压底色，Vue 用 `.astryx-toggle-button[data-is-pressed]`
 *   + 更高特异性 CSS 实现同一视觉效果。
 */

import {computed, defineComponent, h, inject, isVNode, mergeProps, provide, ref, useAttrs, useSlots, useTemplateRef, type Component, type VNodeChild} from 'vue';
import {GROUP_PRESS_POINTERS} from '../../composables/useGroupPressTracking';
import {PressGroupBandContext, PressGroupContext} from '../../composables/pressGroupContext';
import {themeProps} from '../../utils';
import {Button, type ButtonContent, type ButtonSize} from '../Button';
import {useToggleButtonGroup} from './ToggleButtonGroupContext';
import type {ToggleButtonProps} from './ToggleButton.types';

defineOptions({name: 'AstryxToggleButton', inheritAttrs: false});

const props = withDefaults(defineProps<ToggleButtonProps>(), {
  isPressed: undefined,
  elevation: 'none',
  isDisabled: false,
  isLoading: false,
  isIconOnly: false,
  children: undefined,
  icon: undefined,
  pressedIcon: undefined,
});

const emit = defineEmits<{
  pressedChange: [isPressed: boolean, event: MouseEvent];
}>();

const slots = useSlots();
const attrs = useAttrs();
const group = useToggleButtonGroup();
const parentPointers = inject(PressGroupContext, null);
const groupPointers = computed(() => {
  if (group == null) return parentPointers?.value ?? null;
  return group.tracksPress === true && props.value != null ? GROUP_PRESS_POINTERS : null;
});
provide(PressGroupContext, groupPointers);
provide(PressGroupBandContext, computed(() => group != null && groupPointers.value != null));
const buttonRef = useTemplateRef<{el?: HTMLElement | null; focus?: () => void; blur?: () => void}>('buttonRef');
/** 官方 ref 转发到 Button 根元素；Vue 版委托 Button 的 expose。 */
defineExpose({
  el: computed(() => buttonRef.value?.el ?? null),
  focus: () => buttonRef.value?.focus?.(),
  blur: () => buttonRef.value?.blur?.(),
});

function callerAttrs() {
  const {onClick: _onClick, onPressedChange: _onPressedChange, 'data-grouped': _grouped, ...rest} =
    attrs as Record<string, unknown>;
  return rest;
}

// ---------------------------------------------------------------------------
// 受控 / 乐观状态（官方 useOptimistic 的 Vue 近似）
// ---------------------------------------------------------------------------
const committedPressed = computed(() => {
  if (group != null && props.value != null) {
    return group.selectedValues.has(props.value);
  }
  return props.isPressed ?? false;
});
const optimisticPressed = ref<boolean | null>(null);
const isPressed = computed(() => optimisticPressed.value ?? committedPressed.value);
const theme = computed(() => themeProps('toggle-button', {
  isPressed: isPressed.value ? 'true' : 'false',
  elevation: props.elevation,
  grouped: group != null ? 'grouped' : null,
}));
const nextPressed = computed(() => !isPressed.value);
const pendingTransitions = ref(0);
const requestedByClick = new WeakMap<MouseEvent, boolean>();

const LabelContent = defineComponent({
  setup: () => () => {
    const content = props.children ?? props.label;
    if (content != null && (typeof content === 'function' || (typeof content === 'object' && !Array.isArray(content) && !isVNode(content)))) {
      return h(content as Component);
    }
    return content as VNodeChild;
  },
});

const size = computed<ButtonSize>(() => props.size ?? group?.size ?? 'md');
const isDisabled = computed(
  () => (group?.isDisabled ?? false) || props.isDisabled,
);

const resolvedIcon = computed<ButtonContent>(() =>
  isPressed.value && props.pressedIcon ? props.pressedIcon : props.icon,
);

// ---------------------------------------------------------------------------
// 点击（官方 handleClick 逐条）
// ---------------------------------------------------------------------------
function handleClick(event: MouseEvent): void {
  if (isDisabled.value) return;
  // 调用方 onClick 先跑，且永远不替换 toggle 自己的请求。
  const wasPrevented = event.defaultPrevented;
  const next = nextPressed.value;
  props.onClick?.(event);
  if (group != null && props.value != null) {
    group.toggle(props.value);
    event.preventDefault();
    return;
  }
  // 独立 toggle 只被调用方自己的 preventDefault 取消。
  if (!wasPrevented && event.defaultPrevented) return;

  // 官方 onPressedChange(isPressed, event) → Vue 事件 `pressedChange`（ADR-5）。
  // 事件监听（模板 @pressed-change / h(..., {onPressedChange})）与官方 prop 同名
  // 同载荷，因此不再额外调用 props.onPressedChange（否则监听器会被调用两次）。
  requestedByClick.set(event, next);
  emit('pressedChange', next, event);
}

/** pressedChangeAction 经 Button 的 clickAction 通道（组内成员忽略）。 */
const clickAction = computed<((event: MouseEvent) => void | Promise<void>) | undefined>(() => {
  const action = props.pressedChangeAction;
  if (action == null || (group != null && props.value != null)) return undefined;
  return async event => {
    const next = requestedByClick.get(event) ?? nextPressed.value;
    pendingTransitions.value += 1;
    optimisticPressed.value = next;
    try {
      await action(next);
    } finally {
      pendingTransitions.value -= 1;
      // Interruptible presses share one pending transition. Keep the latest
      // intent visible until every action has settled.
      if (pendingTransitions.value === 0) optimisticPressed.value = null;
    }
  };
});

</script>

<style>
@layer astryx-base {
  @media (pointer: coarse) {
    .astryx-toggle-button[data-astryx-press-group-item] .astryx-button__content--hit-area::after {
      content: none;
    }
  }

  /* ==========================================================================
   * ToggleButton.tsx pressedStyles.background —— 按压底色。
   * 官方用 xstyle 叠加在 Button 的 variant 之后（last-wins）；Vue 版用
   * `.astryx-button.astryx-toggle-button[...]` 的双类特异性保证覆盖
   * `[data-variant='ghost']` 的 background-color。
   * ======================================================================== */
  .astryx-button.astryx-toggle-button[data-is-pressed='true'] {
    forced-color-adjust: none;
    background-color: var(--color-overlay-pressed);
    /* 官方 `color: {default: null, …}`：StyleX 的 null 撤销此前合并的 ghost
       `color`（官方按下态按钮上没有 color 原子类，文字继承父级颜色）；
       CSS 无法删除已匹配的声明，`inherit` 是同一计算值。 */
    color: inherit;
  }
  @media (forced-colors: active) {
    .astryx-button.astryx-toggle-button[data-is-pressed='true'] {
      background-color: Highlight;
      color: HighlightText;
    }
  }

  /* ==========================================================================
   * ToggleButton.tsx labelStyles —— 字体加粗 + 宽度预留（防布局跳动）
   * ======================================================================== */
  .astryx-toggle-button__label {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    max-width: 100%;
  }
  .astryx-toggle-button__visible {
    max-width: 100%;
    overflow: clip;
    overflow-clip-margin: 2px;
    text-overflow: ellipsis;
  }
  .astryx-toggle-button__visible--pressed {
    font-weight: var(--font-weight-semibold);
  }
  .astryx-toggle-button__width-reservation {
    max-width: 100%;
    display: block;
    font-weight: var(--font-weight-semibold);
    height: 0;
    overflow: hidden;
    visibility: hidden;
    pointer-events: none;
  }
}
</style>
