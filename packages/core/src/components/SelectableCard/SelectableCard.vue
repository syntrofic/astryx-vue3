<template>
  <Card
    ref="cardRef"
    v-bind="selectableAttrs"
    :variant="props.variant"
    :elevation="props.elevation"
    :padding="props.padding"
    :width="props.width"
    :height="props.height"
    :max-width="props.maxWidth"
    :xstyle="props.xstyle">
    <input
      ref="inputEl" data-astryx-focus-owner=""
      :type="isRadio ? 'radio' : 'checkbox'"
      :name="groupInput?.name"
      :value="groupInput?.value"
      :form="formAttribute"
      :checked="selected"
      :tabindex="isRadio && selected ? 0 : undefined"
      @click="handleCheckedClick"
      :aria-label="props.label"
      :aria-disabled="disabled ? 'true' : undefined"
      class="astryx-selectable-card__sr-only"
      @change="handleInputChange"
      @keydown="handleInputKeydown" />
    <input v-if="member && isRadio && selected && !disabled" type="hidden"
      :name="membership?.submitName" :value="props.value" />
    <slot />
  </Card>
</template>

<script setup lang="ts">
import {computed, inject, nextTick, useTemplateRef, watch} from 'vue';
import {cx, themeProps} from '../../utils';
import {isImeKeyEvent, pressableProps, usePressFeedback} from '../../composables';
import {Card} from '../Card';
import type {SelectableCardProps, SelectableCardMemberProps} from './SelectableCard.types';
import {selectableCardGroupKey} from '../SelectableCardGroup/groupContext';
import {useSelectableCardInput} from './selectableCardInput';
import {registerSelectableInput, restoreSelectableInputs} from './nativeCheckedState';
import {
  chainEventHandlers,
  useSelectableContainer,
} from './selectableContainer';

/**
 * SelectableCard — 可在选中/未选中之间切换的卡片。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/SelectableCard/SelectableCard.tsx`（615 行
 * + `selectableCardInput.ts` 34 行）。
 *
 * DOM 契约（与官方逐字符一致）：
 * ```html
 * <div class="astryx-card … astryx-selectable-card" data-variant="default"
 *      data-elevation="none" data-astryx-pressable="" data-selected="true">
 *   <input type="checkbox" aria-label="…" checked class="…sr-only…" />  <!-- 或 radio -->
 *   <slot />
 * </div>
 * ```
 * - 视觉复用 Card；选中状态通过 Card 的 `--_card-ring` 阴影槽位画内嵌环
 *   （零布局抖动）并同时改 `border-color`（与官方 selected 系列一致）；
 * - 卡片表面**没有** role / tabIndex：可访问角色、名称与选中状态由内部视觉隐藏的
 *   `<input type="checkbox">` 承担，Space 原生切换，Enter 额外接线；
 * - 组内由 SelectableCardGroup 管理表单值、禁用状态和单选清空行为。
 */
defineOptions({name: 'SelectableCard', inheritAttrs: true});

const props = withDefaults(defineProps<SelectableCardProps | SelectableCardMemberProps>(), {
  isDisabled: false,
  isSelected: undefined,
  padding: undefined,
  variant: 'default',
  elevation: 'none',
  width: undefined,
  height: undefined,
  maxWidth: undefined,
  xstyle: undefined,
  onClick: undefined,
  onMouseUp: undefined,
  onPointerDown: undefined,
  onClickCapture: undefined,
});

const emit = defineEmits<{
  /** 官方 `onChange(isSelected)`。 */
  change: [isSelected: boolean];
  /** 受控值的 Vue 惯用写法（`v-model:is-selected`）。 */
  'update:isSelected': [isSelected: boolean];
}>();

const pressable = usePressFeedback();
const cardRef = useTemplateRef<{el: HTMLElement | null}>('cardRef');
const inputEl = useTemplateRef<HTMLInputElement>('inputEl');
watch(inputEl, (input, _, cleanup) => {
  if (input) cleanup(registerSelectableInput(input, () => selected.value));
}, {flush: 'post'});

/** 官方 `use(SelectableCardInputContext)`：组内 radio / 组外 checkbox。 */
const legacyInput = useSelectableCardInput();
const membership = inject(selectableCardGroupKey, null);
const member = computed(() => props.value != null && props.isSelected === undefined && !props.onChange);
const groupInput = computed(() => member.value && membership
  ? {type: membership.inputType, name: membership.groupName, value: props.value}
  : legacyInput);
const selected = computed(() => member.value
  ? membership?.isSelected(props.value!) === true
  : props.isSelected === true);
const disabled = computed(() => props.isDisabled || (member.value && (!membership || membership.isDisabled)));
const isRadio = computed(() => groupInput.value?.type === 'radio');
const clearsWhenChecked = computed(() => member.value && membership?.isClearable && selected.value);
function handleCheckedClick() {
  if (clearsWhenChecked.value && !disabled.value) requestChange();
}

/** 官方 `form`：radio 组或禁用的 checkbox 离开表单。 */
const formAttribute = computed(() =>
  groupInput.value != null && (groupInput.value.type === 'radio' || disabled.value)
    ? ''
    : undefined,
);

/** 根元素（Card 的根 div；Card 通过 defineExpose 暴露 `el`）。 */
function containerEl(): HTMLElement | null {
  return cardRef.value?.el ?? null;
}

/** 官方 `requestChange`：radio 只选中、不取消。 */
function requestChange(): void {
  if (member.value) {
    if (!isRadio.value || !selected.value || clearsWhenChecked.value) {
      membership?.change(props.value!, !selected.value);
    }
    return;
  }
  if (!isRadio.value) {
    const next = !selected.value;
    emit('change', next);
    emit('update:isSelected', next);
  } else if (!selected.value) {
    emit('change', true);
    emit('update:isSelected', true);
  }
}

/** 官方 `handleClick`：禁用时不切换。 */
function handleClick(): void {
  if (!disabled.value) {
    requestChange();
  }
}

const containerInteraction = useSelectableContainer({
  getContainer: containerEl,
  getInteractive: () => inputEl.value,
  onClick: handleClick,
  getDisabled: () => disabled.value,
});

/** 官方 `onClickProp ? e => {onClick(e); onClickProp(e)} : onClick`。 */
function rootClick(event: MouseEvent): void {
  containerInteraction.onClick(event);
  props.onClick?.(event);
}

/** 官方 `onMouseUpProp ? e => {onMouseUp(e); onMouseUpProp(e)} : onMouseUp`。 */
function rootMouseUp(event: MouseEvent): void {
  containerInteraction.onMouseUp(event);
  props.onMouseUp?.(event);
}

/** 官方 `chainEventHandlers(onPointerDown, onPointerDownProp)`。 */
const rootPointerDown = chainEventHandlers<PointerEvent>(
  containerInteraction.onPointerDown,
  event => props.onPointerDown?.(event),
);

function handleInputChange(event: Event): void {
  const input = event.currentTarget as HTMLInputElement;
  if (!disabled.value) requestChange();
  // Native activation mutates checked before Vue knows whether the owner
  // accepted the request. Reconcile against the value after the render flush.
  void nextTick(() => {
    if (inputEl.value === input) restoreSelectableInputs(input);
  });
}

/**
 * 隐藏 input 的 keydown：Space 交给原生切换（避免双触发）；Enter 额外切换；
 * 禁用时吞掉 Enter/Space；IME composing 时忽略。
 */
function handleInputKeydown(event: KeyboardEvent): void {
  if (isImeKeyEvent(event)) return;
  if (disabled.value) {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
    }
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    if (!clearsWhenChecked.value) requestChange();
  } else if (event.key === ' ' && clearsWhenChecked.value) {
    event.preventDefault();
    inputEl.value?.click();
  }
}

/**
 * 官方 `callBeforeLayerHandlers`：在捕获阶段把「卡片内打开的浮层里的点击」
 * 交给消费方 onClick，同时不改变浮层自身处理器看到的事件。
 */
function callBeforeLayerHandlers(
  handler: (event: MouseEvent) => void,
  event: MouseEvent,
): void {
  const {stopPropagation, preventDefault} = event;
  let isDefaultPreventedByCaller = false;
  event.stopPropagation = () => {};
  event.preventDefault = () => {
    isDefaultPreventedByCaller = true;
  };
  try {
    handler(event);
  } finally {
    event.stopPropagation = stopPropagation;
    event.preventDefault = preventDefault;
  }
  if (isDefaultPreventedByCaller) {
    // Vue 的原生事件就是 NativeEvent（官方 React 里是 event.nativeEvent）。
    const nativeEvent = event;
    const currentTarget = event.currentTarget;
    const doc =
      currentTarget instanceof Node
        ? currentTarget.ownerDocument
        : (typeof document !== 'undefined' ? document : null);
    if (doc != null) {
      const cancelDefault = (bubbled: Event) => {
        doc.removeEventListener(nativeEvent.type, cancelDefault);
        if (bubbled === nativeEvent) {
          nativeEvent.preventDefault();
        }
      };
      doc.addEventListener(nativeEvent.type, cancelDefault);
    }
  }
}

/**
 * 官方 `onClickCapture` 组合：只在启用且提供了 onClick 时挂兼容路径；
 * 否则直接透传消费方的捕获处理器。
 */
const captureHandler = computed<((event: MouseEvent) => void) | undefined>(() => {
  const consumer = props.onClickCapture;
  if (disabled.value || !props.onClick) return consumer;
  const onClick = props.onClick;
  return (event: MouseEvent) => {
    const target = event.target;
    if (target instanceof Element) {
      const layerRoot = target.closest('[data-astryx-layer-root]');
      const currentTarget = event.currentTarget;
      if (
        layerRoot != null &&
        !(currentTarget instanceof Node && layerRoot.contains(currentTarget))
      ) {
        callBeforeLayerHandlers(onClick, event);
      }
    }
    consumer?.(event);
  };
});

/**
 * 根元素 attrs（合并到 Card 的根 div 上）：
 * - `themeProps('selectable-card', {variant, selected})` → 稳定类 + `data-variant` +
 *   **始终输出**的 `data-selected="true"|"false"`（官方主题与选中环依赖）；
 * - 启用时展开 `pressableProps` 与容器事件（含捕获阶段兼容路径）；
 *   禁用时根元素不挂 onClick/onMouseUp，仅透传调用方 onPointerDown / onClickCapture。
 */
const selectableAttrs = computed(() => {
  const theme = themeProps('selectable-card', {
    variant: props.variant,
    selected: selected.value ? 'true' : 'false',
    disabled: disabled.value ? 'disabled' : null,
  });
  const attrs: Record<string, unknown> = {
    ...theme,
    'data-pressable-container': 'true',
    class: cx(theme.class, [
      disabled.value && 'astryx-selectable-card--disabled',
    ], props.className),
  };
  if (disabled.value) {
    if (props.onPointerDown) attrs.onPointerdown = props.onPointerDown;
    if (props.onClickCapture) attrs.onClickCapture = props.onClickCapture;
    return attrs;
  }
  Object.assign(attrs, pressable, {
    // Vue 原生事件监听键：`@mouseup` → `onMouseup`、`@click.capture` → `onClickCapture`。
    onClick: rootClick,
    onMouseup: rootMouseUp,
    onPointerdown: rootPointerDown,
    onClickCapture: captureHandler.value,
  });
  return attrs;
});

/** 官方 `ref` 转发到根元素；Vue 版暴露为 `el`。 */
defineExpose({el: computed(() => containerEl())});
</script>

<style>
@layer astryx-base {
  /*
   * 官方 stylex.create({interactive, overlay, disabled, srOnly, selected,
   * selectedBlue … selectedYellow, selectedUnknown}) + focusOutlineProps.focusWithin()。
   * 视觉其余部分（radius/padding/variant/elevation/border）复用 .astryx-card。
   */
  .astryx-selectable-card {
    /* 主题可覆盖的选中环颜色（未知变体的回退环读它）。 */
    --selectable-card-ring-color: var(--color-accent);
    position: relative;
    cursor: pointer;
    /* 选中环走 card 的 box-shadow 槽位，零布局抖动；border-color 同步过渡。 */
    transition-property: box-shadow, border-color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    /* focusOutlineStyles.focusWithin（官方共享 focus ring 工具） */
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }

  /* cursor 的禁用分支（根 div 不会匹配 :disabled/[aria-disabled]；保留官方选择器）。 */
  .astryx-selectable-card:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  @media (prefers-reduced-motion: reduce) and (not (pointer: coarse)) {
    .astryx-selectable-card {
      transition-property: opacity;
      transition-duration: 0s;
    }
  }

  @media (prefers-reduced-motion: reduce) and (pointer: coarse) {
    .astryx-selectable-card {
      transition-property: opacity;
      transition-duration: min(var(--duration-exit), 200ms);
      transition-timing-function: var(--ease-exit);
    }
  }

  /* focusOutlineStyles.focusWithin：任意后代获得 :focus-visible 时在根上画环。 */
  .astryx-selectable-card:has(:focus-visible) {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* ---- overlay：hover/按压叠加层（根元素上的 --_press-overlay + ::after）---- */
  .astryx-selectable-card {
    --_nested-press-paint: initial;
    --_nested-press-rest: transparent;
    --_press-overlay: transparent;
  }

  .astryx-selectable-card:where(
      :not(:disabled, [aria-disabled='true'])
    ):active {
    --_press-overlay: var(--_nested-press-paint, var(--color-overlay-pressed));
  }

  @media (pointer: coarse) {
    .astryx-selectable-card:where(
        :not(:disabled, [aria-disabled='true'])
      ):active {
      --_press-overlay: transparent;
    }
  }

  @media (hover: hover) {
    .astryx-selectable-card:where(
        :not(:disabled, [aria-disabled='true'])
      ):hover:where(:not(:disabled, [aria-disabled='true'])) {
      --_nested-press-rest: var(--color-overlay-hover);
      --_press-overlay: var(--color-overlay-hover);
    }

    .astryx-selectable-card:where(
        :not(:disabled, [aria-disabled='true'])
      ):active {
      --_press-overlay: var(--_nested-press-paint, var(--color-overlay-pressed));
    }
  }

  .astryx-selectable-card::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    transition-property: background-color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    background-color: var(--_press-overlay);
  }

  @media (prefers-reduced-motion: reduce) and (not (pointer: coarse)) {
    .astryx-selectable-card::after {
      transition-duration: 0s;
    }
  }

  @media (prefers-reduced-motion: reduce) and (pointer: coarse) {
    .astryx-selectable-card::after {
      transition-property: opacity;
      transition-duration: min(var(--duration-exit), 200ms);
      transition-timing-function: var(--ease-exit);
    }
  }

  .astryx-selectable-card[data-astryx-press='on']::after,
  .astryx-selectable-card[data-astryx-press='fading']::after {
    transition-property: none;
    background-color: transparent;
    background-image: var(--_press-paint-image);
  }

  /* 禁用：降低不透明度并去掉手型光标。 */
  .astryx-card.astryx-selectable-card.astryx-selectable-card--disabled {
    cursor: default;
    opacity: 0.5;
  }

  /* 视觉隐藏的原生 input（srOnly）。 */
  .astryx-selectable-card__sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border-width: 0;
  }

  /* ---- selected：默认/transparent/muted 用 accent（官方 selected 系列）---- */
  .astryx-card.astryx-selectable-card[data-selected='true'][data-variant='default'],
  .astryx-card.astryx-selectable-card[data-selected='true'][data-variant='transparent'],
  .astryx-card.astryx-selectable-card[data-selected='true'][data-variant='muted'] {
    border-color: var(--color-accent);
    --_card-ring: inset 0 0 0 2px var(--color-accent);
  }

  /* ---- selected：调色板变体各自用 --color-border-<name> ---- */
  .astryx-card.astryx-selectable-card[data-selected='true'][data-variant='blue'] {
    border-color: var(--color-border-blue);
    --_card-ring: inset 0 0 0 2px var(--color-border-blue);
  }

  .astryx-card.astryx-selectable-card[data-selected='true'][data-variant='cyan'] {
    border-color: var(--color-border-cyan);
    --_card-ring: inset 0 0 0 2px var(--color-border-cyan);
  }

  .astryx-card.astryx-selectable-card[data-selected='true'][data-variant='gray'] {
    border-color: var(--color-border-gray);
    --_card-ring: inset 0 0 0 2px var(--color-border-gray);
  }

  .astryx-card.astryx-selectable-card[data-selected='true'][data-variant='green'] {
    border-color: var(--color-border-green);
    --_card-ring: inset 0 0 0 2px var(--color-border-green);
  }

  .astryx-card.astryx-selectable-card[data-selected='true'][data-variant='orange'] {
    border-color: var(--color-border-orange);
    --_card-ring: inset 0 0 0 2px var(--color-border-orange);
  }

  .astryx-card.astryx-selectable-card[data-selected='true'][data-variant='pink'] {
    border-color: var(--color-border-pink);
    --_card-ring: inset 0 0 0 2px var(--color-border-pink);
  }

  .astryx-card.astryx-selectable-card[data-selected='true'][data-variant='purple'] {
    border-color: var(--color-border-purple);
    --_card-ring: inset 0 0 0 2px var(--color-border-purple);
  }

  .astryx-card.astryx-selectable-card[data-selected='true'][data-variant='red'] {
    border-color: var(--color-border-red);
    --_card-ring: inset 0 0 0 2px var(--color-border-red);
  }

  .astryx-card.astryx-selectable-card[data-selected='true'][data-variant='teal'] {
    border-color: var(--color-border-teal);
    --_card-ring: inset 0 0 0 2px var(--color-border-teal);
  }

  .astryx-card.astryx-selectable-card[data-selected='true'][data-variant='yellow'] {
    border-color: var(--color-border-yellow);
    --_card-ring: inset 0 0 0 2px var(--color-border-yellow);
  }

  @media (forced-colors: active) {
    .astryx-selectable-card[data-selected='true']::after {
      border-width: 2px;
      border-style: solid;
      border-color: Highlight;
    }
    .astryx-selectable-card[data-selected='true'][data-disabled='disabled']::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: inherit;
      pointer-events: none;
    }
  }
  /* ---- selectedUnknown：主题追加的变体，环色由提供填充色的主题决定 ---- */
  .astryx-card.astryx-selectable-card[data-selected='true'] {
    --_card-ring: inset 0 0 0 2px var(--selectable-card-ring-color);
  }
}
</style>
