<template>
  <Field
    v-bind="fieldBindings"
    :class="[container.className, attrs.class]"
    :style="container.style">
    <div
      ref="groupEl"
      role="radiogroup"
      v-bind="groupAttrs()"
      :data-testid="getDataTestId(props)"
      class="astryx-radio-list"
      :class="controlClass"
      @focusin="handleFocus"
      @change="handleNativeChange"
      @keydown="handleKeyDown"
      @focusout="handleBlur">
      <slot><GroupContent /></slot>
    </div>
    <!-- 官方在 Field 的子节点位置渲染禁用原因 tooltip（Field 根内最后一项）。 -->
    <Tooltip
      v-if="showsDisabledMessage"
      :id="disabledMessageTooltipId"
      :anchor="groupEl"
      :content="disabledMessage"
      placement="above"
      :focus-trigger="'always'" />
  </Field>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/RadioList/RadioList.tsx（519 行）

/**
 * @file RadioList.vue
 * @input props（见 RadioList.types.ts）+ 默认插槽（RadioListItem 列表）
 * @output 与官方 SSR 同构的单选组：根 `.astryx-field`（Field 等价标记）→ 组标签
 *   span（`astryx-field-label`，可带描述）→ `role="radiogroup"` 的
 *   `.astryx-radio-list[data-orientation][data-size]`；`status.message` 时追加
 *   FieldStatus（detached）。
 * @position 单选组；组状态经 provide/inject 传给 RadioListItem。
 *
 * 行为逐条对齐官方：
 * - 方向 / 尺寸反射为 `data-orientation` / `data-size`（themeProps('radio-list')）。
 * - `aria-labelledby` = 组标签 id（+调用方）；`aria-describedby` 顺序：调用方 →
 *   描述 → 状态消息；错误状态 → `aria-invalid`；必填 → `aria-required`。
 * - 键盘：原生 `input[type=radio]` 同 name 组自带 roving tabindex（方向键/空格由
 *   浏览器完成），本组件只补官方那两处「Tab 进入无选中组」的确定性修正：
 *   无选中时 forward 入口 → 首个可用 radio，backward → 最后一个；
 *   Tab 按下时暂时把同组其它 radio 的 tabindex 设为 -1，让 Tab 离开整组，
 *   随后恢复（官方 handleFocus / handleKeyDown / restoreTabIndexes 逐条移植）。
 *
 * 依赖组件：`Field`（`../Field`，与官方一致复用）承担标签/描述/状态/宽度。
 *
 * - `Indicator` 已接入：RadioListItem 通过 `useIndicator('radio')`（components/Indicator）
 *   渲染默认 radio visual，指示器 DOM/样式不再内联在本目录。
 * - 整组的禁用原因由 Tooltip 显示，并通过 aria-describedby 连接。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {
  computed,
  defineComponent,
  nextTick,
  onBeforeUnmount,
  ref,
  useAttrs,
  useId,
  useTemplateRef,
} from 'vue';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {Field, useFieldInputStyling, useResolvedRequired} from '../Field';
import {isElement, isNode} from '../../composables/nodeType';
import {Tooltip} from '../Tooltip';
import {useLayerId} from '../Layer';
import {
  provideRadioListContext,
  provideRadioListReason,
  type RadioListContextValue,
} from './RadioListContext';
import type {RadioListProps} from './RadioList.types';

defineOptions({name: 'AstryxRadioList', inheritAttrs: false});

const props = withDefaults(defineProps<RadioListProps>(), {
  isLabelHidden: false,
  orientation: 'vertical',
  isDisabled: false,
  isRequired: false,
  isOptional: false,
  size: 'md',
  value: undefined,
  defaultValue: '',
});

const emit = defineEmits<{
  /** 官方 `onChange(value)` 的事件形态。 */
  change: [value: string];
  /** `v-model:value` 支持。 */
  'update:value': [value: string];
}>();

const GroupContent = defineComponent({setup: () => () => props.children});
const attrs = useAttrs();
const {container} = useFieldInputStyling('RadioList', props, {
  get containerXstyle() { return props.containerXstyle; },
  get containerClassName() { return props.containerClassName; },
  get containerStyle() { return props.containerStyle; },
});
const groupEl = useTemplateRef<HTMLDivElement>('groupEl');
defineExpose({el: groupEl});
const isEffectivelyRequired = useResolvedRequired({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});

const internalValue = ref<string>(props.defaultValue);
const isControlled = computed(
  () => (props.value as string | undefined) !== undefined,
);
const currentValue = computed<string>(() =>
  isControlled.value ? (props.value as string) : internalValue.value,
);
const autoName = useId();
const name = computed(() => props.htmlName ?? autoName);
const labelId = useId();
const descriptionId = useId();
const statusMessageId = useId();
/**
 * 禁用原因 tooltip 的表面 id（官方 `disabledMessageTooltip.describedBy`）。
 * 组与每个 radio 都在 `aria-describedby` 里引用它（FR1/FR5）。
 */
const disabledMessageTooltipId = useLayerId() + '-description';
const showsDisabledMessage = computed(
  () => props.isDisabled && !!props.disabledMessage,
);


function setValue(next: string): void {
  if (!isControlled.value) internalValue.value = next;
  emit('update:value', next);
  emit('change', next);
}

provideRadioListContext(
  computed<RadioListContextValue>(() => ({
    name: name.value,
    value: currentValue.value,
    onChange: setValue,
    isDisabled: props.isDisabled,
    hasDisabledMessage: showsDisabledMessage.value,
    isRequired: props.isRequired,
    size: props.size,
    status: props.status,
  })),
);
provideRadioListReason(
  computed(() => showsDisabledMessage.value ? disabledMessageTooltipId : undefined),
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
  labelTooltip: props.labelTooltip,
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

const controlClass = computed(() => cx(props.controlClassName));

function groupAttrs(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  // 调用方其余 attrs 落在 radiogroup（官方 `{...rest}` 的位置）。
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class' || key === 'style') continue;
    if (key === 'aria-labelledby' || key === 'aria-describedby') continue;
    if (key === 'onFocus' || key === 'onBlur' || key === 'onKeydown' || key === 'onKeyDown') continue;
    if (key === 'onChange' || key === 'onUpdate:value') continue;
    out[key] = value;
  }
  // themeProps('radio-list', {orientation, size}) 的 data-* 反射
  const {class: _class, ...data} = themeProps('radio-list', {
    orientation: props.orientation,
    size: props.size,
  });
  Object.assign(out, data);
  out['role'] = 'radiogroup';
  const callerLabelledBy = attrs['aria-labelledby'];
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
  if (showsDisabledMessage.value) describedBy.push(disabledMessageTooltipId);
  if (describedBy.length > 0) out['aria-describedby'] = describedBy.join(' ');
  if (props.isDisabled) out['aria-disabled'] = 'true';
  if (isEffectivelyRequired.value) out['aria-required'] = 'true';
  if (props.status?.type === 'error') out['aria-invalid'] = 'true';
  const style = toStyle(props.controlXstyle as XStyle, props.controlStyle);
  if (style != null) out['style'] = style;
  return out;
}

// ---------------------------------------------------------------------------
// 键盘：无选中组的 Tab 入口确定化 + Tab 离开整组（官方 handleFocus/handleKeyDown）
// ---------------------------------------------------------------------------
function handleFocus(event: FocusEvent): void {
  moveFocusAtEntry(event);
  if (!event.defaultPrevented) props.onFocus?.(event);
}

function moveFocusAtEntry(event: FocusEvent): void {
  if (currentValue.value !== '') return;
  const group = groupEl.value;
  if (!group) return;
  const relatedTarget = event.relatedTarget;
  if (isNode(relatedTarget)) {
    if (group.contains(relatedTarget)) return;
  } else if (
    group.ownerDocument.activeElement &&
    group.ownerDocument.activeElement !== event.target &&
    group.contains(group.ownerDocument.activeElement)
  ) {
    return;
  }
  const radios = Array.from(
    group.querySelectorAll<HTMLInputElement>(
      'input[type="radio"]:not([disabled])',
    ),
  );
  if (radios.length === 0) return;
  const target = event.target as HTMLElement;
  const targetIndex = radios.findIndex(radio => radio === target);
  if (targetIndex === -1) return;
  const isBackwardEntry = targetIndex === radios.length - 1;
  const intended = isBackwardEntry ? radios[radios.length - 1] : radios[0];
  if (intended != null && target !== intended) intended.focus();
}

// A rejected controlled change also unchecks the formerly selected sibling natively.
async function handleNativeChange(event: Event): Promise<void> {
  const target = event.target;
  if (!isElement(target) || !target.matches('input[type="radio"]') ||
      (target as HTMLInputElement).name !== name.value) return;
  await nextTick();
  const group = groupEl.value;
  if (!group?.contains(target) || target.closest('[role="radiogroup"]') !== group) return;
  for (const radio of group.querySelectorAll<HTMLInputElement>('input[type="radio"]')) {
    if (radio.name === name.value && radio.closest('[role="radiogroup"]') === group) {
      radio.checked = radio.value === currentValue.value;
    }
  }
}

let pendingRestore: (() => void) | null = null;
function restoreTabIndexes(): void {
  const restore = pendingRestore;
  pendingRestore = null;
  restore?.();
}
function handleKeyDown(event: KeyboardEvent): void {
  const caller = props.onKeyDown ?? (attrs.onKeydown as ((event: KeyboardEvent) => void) | undefined);
  if (event.defaultPrevented) return;
  if (event.key !== 'Tab' || event.ctrlKey || event.metaKey) {
    caller?.(event);
    return;
  }
  restoreTabIndexes();
  const group = groupEl.value;
  const from = event.target;
  if (
    group == null ||
    !isElement(from) ||
    !(from as Element).matches('input[type="radio"]') ||
    (from as HTMLInputElement).name !== name.value
  ) {
    caller?.(event);
    return;
  }
  const others = Array.from(
    group.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
  ).filter(radio => radio !== from && radio.name === name.value);
  if (others.length === 0) {
    caller?.(event);
    return;
  }
  const saved = others.map(
    radio => [radio, radio.getAttribute('tabindex')] as const,
  );
  for (const radio of others) radio.tabIndex = -1;
  pendingRestore = () => {
    for (const [radio, tabIndex] of saved) {
      if (tabIndex == null) radio.removeAttribute('tabindex');
      else radio.setAttribute('tabindex', tabIndex);
    }
  };
  setTimeout(restoreTabIndexes, 0);
  caller?.(event);
}
function handleBlur(event: FocusEvent): void {
  restoreTabIndexes();
  if (!event.defaultPrevented) props.onBlur?.(event);
}
onBeforeUnmount(() => {
  if (pendingRestore != null) restoreTabIndexes();
});
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * RadioList.tsx / RadioListItem.tsx stylex.create —— 逐条照抄官方声明
   * （RadioListItem 的行布局/槽由 Item 提供；这里是组容器 + 圆圈/input/
   *  indicatorSlot 与 rowStyles.root 等组件自有声明）
   * ======================================================================== */
  .astryx-radio-list {
    display: flex;
  }
  .astryx-radio-list[data-orientation='vertical'] {
    flex-direction: column;
    gap: var(--spacing-2);
  }
  .astryx-radio-list[data-orientation='horizontal'] {
    flex-direction: row;
    gap: var(--spacing-5);
  }
  /* ---- RadioListItem.tsx styles ---- */
  .astryx-item.astryx-radio-list-item.astryx-radio-list-item {
    /* 官方 rowStyles.root：中和 Item 的交互行外观（theme 可在 astryx-theme 层覆写） */
    padding-block: 0;
    padding-inline: 0;
    border-radius: 0;
    min-width: 0;
    background-color: transparent;
    /* rowStyles.cellWithoutLayer：官方组合同时移除 Item 的 image 变体与整层
       触摸按压层；行自己的按压由圆圈 wrapper 的覆盖层绘制。 */
    background-image: none;
  }
  .astryx-radio-list-item__wrapper {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    isolation: isolate;
  }
  .astryx-radio-list-item__wrapper--press-overlay::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 50%;
    pointer-events: none;
    background-color: var(--_radio-row-press, transparent);
  }
  .astryx-radio-list-item__input {
    position: absolute;
    top: 50%;
    left: 50%;
    margin: 0;
    padding: 0;
    opacity: 0;
    cursor: pointer;
    z-index: 1;
    transform: var(--astryx-radio-list-item-transform);
  }
  .astryx-radio-list-item__input:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-radio-list-item__input--sm {
    width: 20px;
    height: 20px;
  }
  .astryx-radio-list-item__input--md {
    width: 24px;
    height: 24px;
  }
  .astryx-radio-list-item__input--disabled {
    cursor: default;
  }
  @media (pointer: coarse) {
    .astryx-radio-list-item__input {
      min-width: 24px;
      min-height: 24px;
    }
    /* ---- touchHitAreaStyles.layer（官方 internal/touchHitArea.stylex.ts） ----
     * 粗指针下行的 `::after` 是不可见命中带；insets 由 useTouchHitArea 测量写
     * 到行根（Item）上（行根已 position: relative）。 */
    .astryx-radio-list-item--hit-area::after {
      content: '';
      position: absolute;
      inset: calc((var(--astryx-hit-inset-top, 0px) + var(--_hit-border-top, 0px)) * -1) calc((var(--astryx-hit-inset-right, 0px) + var(--_hit-border-right, 0px)) * -1) calc((var(--astryx-hit-inset-bottom, 0px) + var(--_hit-border-bottom, 0px)) * -1) calc((var(--astryx-hit-inset-left, 0px) + var(--_hit-border-left, 0px)) * -1);
      clip-path: polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, var(--astryx-hit-inset-left, 0px) var(--astryx-hit-inset-top, 0px), calc(100% - var(--astryx-hit-inset-right, 0px)) var(--astryx-hit-inset-top, 0px), calc(100% - var(--astryx-hit-inset-right, 0px)) calc(100% - var(--astryx-hit-inset-bottom, 0px)), var(--astryx-hit-inset-left, 0px) calc(100% - var(--astryx-hit-inset-bottom, 0px)), var(--astryx-hit-inset-left, 0px) var(--astryx-hit-inset-top, 0px));
    }
  }
  .astryx-radio-list-item__indicator-slot {
    display: contents;
  }

  /* StyleX composition removes Item's conditional row paint wholesale; in the
     semantic CSS port the same row needs explicit later, higher-specificity
     neutralizations so those conditional rules do not win the cascade. */
  @media (hover: hover) {
    .astryx-item.astryx-radio-list-item.astryx-radio-list-item.astryx-radio-list-item:where(:not(:disabled, [aria-disabled='true'])):not(.astryx-item--highlighted):not(.astryx-item--selected):hover {
      background-color: transparent;
    }
  }
  .astryx-item.astryx-radio-list-item.astryx-radio-list-item.astryx-radio-list-item:where(:not(:disabled, [aria-disabled='true'])):not(.astryx-item--highlighted):not(.astryx-item--selected):active,
  .astryx-item.astryx-radio-list-item.astryx-radio-list-item.astryx-radio-list-item:where(:not(:disabled, [aria-disabled='true'])):is(.astryx-item--highlighted, .astryx-item--selected):active {
    background-color: transparent;
  }
  .astryx-item.astryx-radio-list-item.astryx-radio-list-item.astryx-radio-list-item:is([data-astryx-press='on'], [data-astryx-press='fading']) {
    background-image: none;
  }

  /* rowPressLayerStyles.cellWithoutLayer 的层关闭臂：合成层不存在时行也
     不建立它的隔离上下文；按压控制器作画期间 `::before` 明确为空。官方同一
     合成同时“keeps the strength's own release”——radio 行自己没有 ::before
     层，圆圈的 image 仍靠行上的 --astryx-press-alpha 主线程释放，所以 coarse
     下把 Item cell 关掉的 pressRelease 恢复回来。 */
  @media (pointer: coarse) {
    .astryx-item.astryx-radio-list-item.astryx-radio-list-item.astryx-radio-list-item:is([data-astryx-press='on'], [data-astryx-press='fading']) {
      isolation: auto;
    }
    .astryx-item.astryx-radio-list-item.astryx-radio-list-item.astryx-radio-list-item[data-astryx-press='fading'] {
      animation-name: astryx-item-press-release;
    }
    .astryx-item.astryx-radio-list-item.astryx-radio-list-item.astryx-radio-list-item:where(:not(:disabled, [aria-disabled='true'])):is([data-astryx-press='on'], [data-astryx-press='fading'])::before {
      content: none;
    }
  }

  /* rowPressPaintStyles.radioRow：只有控制器不代画的 `:active` 才落到圆圈
     的填充变量；嵌套控件自己的 active 不算行的按压。列表与官方
     NESTED_CONTROL_ACTIVE 相同（radio input 除外，因为它是本行动作）。 */
  .astryx-item.astryx-radio-list-item:active:not([data-astryx-press='on'], [data-astryx-press='fading']):not(:has(
    button:not([aria-readonly='true']):active,
    a:not([aria-readonly='true']):active,
    input:not([type='radio'], [aria-readonly='true']):active,
    select:not([aria-readonly='true']):active,
    textarea:not([aria-readonly='true']):active,
    [role='button']:not([aria-readonly='true']):active,
    [role='link']:not([aria-readonly='true']):active,
    [role='checkbox']:not([aria-readonly='true']):active,
    [role='radio']:not([aria-readonly='true']):active,
    [role='switch']:not([aria-readonly='true']):active,
    [role='tab']:not([aria-readonly='true']):active,
    [role='menuitem']:not([aria-readonly='true']):active,
    [role='option']:not([aria-readonly='true']):active,
    [role='combobox']:not([aria-readonly='true']):active,
    [role='listbox']:not([aria-readonly='true']):active,
    [role='slider']:not([aria-readonly='true']):active,
    [role='spinbutton']:not([aria-readonly='true']):active,
    [data-pressable-container]:not([aria-readonly='true']):active
  )) {
    --_radio-row-press: var(--color-overlay-pressed);
  }
  @media (pointer: coarse) {
    .astryx-item.astryx-radio-list-item:active:not([data-astryx-press='on'], [data-astryx-press='fading']) {
      --_radio-row-press: transparent;
    }
  }

  /* indicatorPressPaintStyles.image：控制器作画期间圆圈覆盖层画行继承来的
     strength-aware press image；scope 只在启用行上（官方 marker 同款）。 */
  .astryx-item.astryx-radio-list-item.astryx-indicator__scope[data-astryx-press='on'] .astryx-radio-list-item__wrapper--press-overlay::after,
  .astryx-item.astryx-radio-list-item.astryx-indicator__scope[data-astryx-press='fading'] .astryx-radio-list-item__wrapper--press-overlay::after,
  .astryx-item.astryx-radio-list-item[data-astryx-indicator-scope][data-astryx-press='on'] .astryx-radio-list-item__wrapper--press-overlay::after,
  .astryx-item.astryx-radio-list-item[data-astryx-indicator-scope][data-astryx-press='fading'] .astryx-radio-list-item__wrapper--press-overlay::after {
    background-image: var(--_press-paint-image);
  }
}
</style>
