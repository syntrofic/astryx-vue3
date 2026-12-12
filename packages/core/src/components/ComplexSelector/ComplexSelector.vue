<template>
  <!--
    官方 ComplexSelector DOM（SSR 关闭态，逐节点对齐）：
    <div class="astryx-field">
      <label id=labelId for=triggerId class="astryx-field-label">Label</label>
      <div>（Field 的输入/状态包装层）
        <div data-astryx-pressable class="astryx-complex-selector"
             data-variant data-size [data-status]>
          [startIcon] <button role=combobox aria-haspopup=dialog …>triggerLabel</button>
          [Spinner] [statusTip | chevron with themeProps('complex-selector-indicator-icon')]
        </div>
        <template>（Layer 关闭态惰性哨兵）
      </div>
    </div>
    renderTrigger 模式：不渲染 Field / 控件盒，只输出调用方控件 + 哨兵。
  -->
  <template v-if="hasCallerTrigger">
    <Rendered v-if="renderTriggerNode != null" :content="renderTriggerNode" />
    <slot v-else name="trigger" v-bind="renderTriggerProps" />
    <Layer
      :open="isOpen"
      :anchor="anchorEl"
      :placement="placement"
      :alignment="alignment"
      :offset="'var(--spacing-1)'"
      :light-dismiss="true"
      :dismiss-on-escape="true"
      :trap-focus="true"
      :autofocus="true"
      :return-focus="false"
      role="dialog"
      :aria-label="label"
      v-bind="themeProps('complex-selector-popup')"
      class="astryx-complex-selector__popup"
      @update:open="handleSurfaceOpenChange">
      <Content />
    </Layer>
    <DisabledMessageTooltip v-if="showsDisabledMessage" />
  </template>
  <Field
    v-else
    :label="label"
    :is-label-hidden="isLabelHidden"
    :description="description"
    :input-i-d="ids.triggerId"
    :label-i-d="ids.labelId"
    :description-i-d="description ? ids.descriptionId : undefined"
    :is-optional="isOptional"
    :is-required="isRequired"
    :is-disabled="isDisabled"
    :status="fieldStatus"
    :status-variant="effectiveStatusVariant"
    :label-tooltip="labelTooltip"
    :width="width"
    :xstyle="container.xstyle"
    :class="container.className"
    :style="container.style">
    <div
      :ref="setAnchorEl"
      v-bind="rootBindings"
      :class="rootClasses"
      :style="controlStyle"
      @click="handleControlBoxClick">
      <Rendered v-if="startIconNode != null" :content="startIconNode" />
      <button
        :ref="setTriggerEl"
        v-bind="buttonAttrs"
        :id="ids.triggerId"
        type="button"
        role="combobox"
        aria-haspopup="dialog"
        :aria-expanded="isOpen"
        :aria-controls="ids.contentId"
        :aria-describedby="describedBy"
        :aria-labelledby="triggerLabelledBy"
        :aria-required="isEffectivelyRequired ? 'true' : undefined"
        :aria-invalid="status?.type === 'error' ? 'true' : undefined"
        :aria-busy="isBusy ? 'true' : undefined"
        :aria-disabled="isDisabled ? 'true' : callerAriaDisabled"
        :data-testid="callerTestId"
        class="astryx-complex-selector__trigger"
        @click="handleTriggerClick"
        @keydown="handleBuiltInTriggerKeyDown">
        <span class="astryx-complex-selector__text">
          <slot name="trigger-label">
            <Rendered v-if="triggerLabelNode != null" :content="triggerLabelNode" />
          </slot>
        </span>
      </button>
      <Spinner v-if="isBusy" size="sm" aria-hidden="true" />
      <template v-if="hasStatusTooltip">
        <button
          ref="statusButtonEl"
          type="button"
          class="astryx-complex-selector__status-tip astryx-complex-selector__status-button"
          :aria-label="statusButtonLabel"
          :aria-describedby="statusTooltipId"
          @click.stop>
          <Icon
            :icon="STATUS_ICON_MAP[status!.type]"
            size="sm"
            :color="status!.type"
            v-bind="themeProps('input-status-icon', {size: 'sm', status: status!.type})" />
        </button>
        <Tooltip
          :id="statusTooltipId"
          :anchor="statusButtonEl"
          :content="status!.message"
          placement="above"
          touch-trigger="tap" />
      </template>
      <span
        v-else-if="showStatusTip"
        class="astryx-complex-selector__status-tip">
        <Icon
          :icon="STATUS_ICON_MAP[status!.type]"
          size="sm"
          :color="status!.type"
          v-bind="themeProps('input-status-icon', {
            size: 'sm',
            status: status!.type,
          })" />
      </span>
      <Icon
        v-else
        icon="chevronDown"
        size="sm"
        color="secondary"
        :class="[
          'astryx-complex-selector__trigger-icon',
          {'astryx-complex-selector__trigger-icon--open': isOpen},
        ]"
        v-bind="themeProps('complex-selector-indicator-icon', {
          state: isOpen ? 'expanded' : 'collapsed',
        })" />

    </div>
        <Layer
          :open="isOpen"
          :anchor="anchorEl"
          :placement="placement"
          :alignment="alignment"
          :offset="'var(--spacing-1)'"
          :light-dismiss="true"
          :dismiss-on-escape="true"
          :trap-focus="true"
          :autofocus="true"
          :return-focus="false"
          role="dialog"
          :aria-label="label"
          v-bind="themeProps('complex-selector-popup')"
          class="astryx-complex-selector__popup"
          @update:open="handleSurfaceOpenChange">
          <Content />
        </Layer>
    <DisabledMessageTooltip v-if="showsDisabledMessage" />
  </Field>
</template>

<script setup lang="ts" generic="Value = unknown">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ComplexSelector/ComplexSelector.tsx（1092 行）

/**
 * @file ComplexSelector.vue
 * @input props: label / value / triggerLabel / placeholder / children /
 *   variant / size / status / statusVariant / isDisabled / isLoading /
 *   renderTrigger / placement / alignment / handleRef / expose 等
 *   slots: default（内容渲染函数：{value, onChange, close, state}）/
 *          trigger（自绘控件：triggerProps）/ trigger-label
 * @output 富选择器外壳：Field + 控件盒（combobox + dialog popup）+ 自绘
 *   trigger / 内容渲染；命令式 handle（open/close/toggle/isOpen）。
 * @position ComplexSelector 家族入口。
 *
 * 官方行为逐条对齐：
 * - trigger 点击切换 dialog popup；ArrowDown 打开；Escape / 外部点击关闭；
 * - 关闭时焦点回到 trigger（官方 isFocusLost 判断）；
 * - disabled：保留 tab stop、`aria-disabled`、吞掉点击，内容 commit 也被拦截；
 * - `renderTrigger` 模式：调用方控件成为锚点 + 焦点返回目标 + combobox 语义；
 * - 异步选择在 action 结算前发布乐观值与 busy 状态。
 */

import {
  computed,
  createTextVNode,
  defineComponent,
  Fragment,
  h,
  isVNode,
  onMounted,
  ref,
  shallowRef,
  useAttrs,
  useId,
  watch,
  type Component,
  type FunctionalComponent,
  type VNode,
} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {mergeRefs} from '../../composables/useMergedRefs';
import {isFocusLost} from '../../utils/focusReturn';
import {withholdCallerHandlers} from '../../utils/disabledInteraction';
import {joinAriaIDs} from '../../utils/inputAria';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import statusEnglish from '../../i18n/generated-english/hooks/useInputStatusIcon.generated';
import selectorEnglish from '../../i18n/generated-english/Selector/Selector.generated';
import {Tooltip, useTooltip} from '../Tooltip';
import {useBusyAnnouncement, useDevWarning, usePressFeedback} from '../../composables';
import {Field, useFieldInputStyling, useResolvedRequired} from '../Field';
import {inputWrapperStyles} from '../Field';
import {Icon, renderIconSlot} from '../Icon';
import {Layer} from '../Layer';
import {resolveAnchor} from '../Layer/resolveAnchor';
import {Spinner} from '../Spinner';
import type {IconName} from '../Icon';
import type {
  ComplexSelectorHandle,
  ComplexSelectorProps,
  ComplexSelectorRenderState,
  ComplexSelectorRenderTriggerProps,
  ComplexSelectorStatusType,
} from './ComplexSelector.types';

defineOptions({name: 'AstryxComplexSelector', inheritAttrs: false});

const props = withDefaults(defineProps<ComplexSelectorProps<Value>>(), {
  isLabelHidden: false,
  isOptional: false,
  isRequired: false,
  isDisabled: false,
  isLoading: false,
  size: 'md',
  variant: 'input',
  statusVariant: 'attached',
  placement: 'below',
  alignment: 'start',
  children: undefined,
  triggerLabel: undefined,
  placeholder: undefined,
  startIcon: undefined,
});

const emit = defineEmits<{
  (e: 'change', value: Value): void;
  (e: 'update:value', value: Value): void;
  (e: 'openChange', isOpen: boolean): void;
}>();

const attrs = useAttrs() as Record<string, unknown>;
const pressable = usePressFeedback();
registerEnglishFallback(statusEnglish);
registerEnglishFallback(selectorEnglish);
const t = useComponentTranslator();

// ---- ids（React 同形：_R_<n>_ / _R_<n>H1_ …；悬空 aria-controls 需逐字符一致） --
const base = useId();
const root = /^v-(\d+)$/.exec(base)?.[1] ?? base.replace(/^v-/, '');
const make = (suffix: string) => `_R_${root}${suffix}_`;
const ids = {
  get triggerId() { return (attrs.id as string | undefined) ?? make(''); },
  labelId: make('H1'),
  contentId: make('H2'),
  descriptionId: make('H3'),
  statusMessageId: make('H4'),
};

const callerTestId = computed(
  () =>
    (props as {dataTestid?: string}).dataTestid ??
    (props['data-testid'] as string | undefined),
);

// ---- 受控 / 状态 -----------------------------------------------------------
const isOpen = ref(false);
const pendingActions = ref(0);
const optimistic = shallowRef<{value: Value} | null>(null);
const currentValue = computed(() => optimistic.value ? optimistic.value.value : props.value);
const isBusy = computed(() => props.isLoading || pendingActions.value > 0);
const isEffectivelyRequired = useResolvedRequired({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});
const effectiveStatusVariant = computed(() =>
  props.variant !== 'input' && props.statusVariant === 'attached'
    ? 'detached'
    : props.statusVariant,
);
const triggerLabelNode = computed(() =>
  toVNodeContent(props.triggerLabel ?? props.placeholder ?? t('@astryx.selector.placeholder')),
);
const showStatusTip = computed(
  () => props.status != null && effectiveStatusVariant.value !== 'detached',
);
const statusButtonEl = ref<HTMLButtonElement | null>(null);
const statusTooltipId = useId();
const hasStatusTooltip = computed(() =>
  effectiveStatusVariant.value === 'tooltip' && !!props.status?.message,
);
const statusButtonLabel = computed(() => props.status
  ? t(`@astryx.input.statusButton.${props.status.type}`)
  : undefined);
const showsDisabledMessage = computed(() => props.isDisabled && !!props.disabledMessage);
const controlStyle = computed(() => toStyle(props.controlXstyle, props.controlStyle));

const STATUS_ICON_MAP: Record<ComplexSelectorStatusType, IconName> = {
  warning: 'warning',
  error: 'error',
  success: 'success',
};

// ---- Field 盒 / 控件盒 ------------------------------------------------------
const {container} = useFieldInputStyling(
  'ComplexSelector',
  attrs,
  {
    get containerXstyle() { return props.containerXstyle; },
    get containerClassName() { return props.containerClassName; },
    get containerStyle() { return props.containerStyle; },
  },
);


const fieldStatus = computed(() =>
  props.status == null
    ? undefined
    : {
        type: props.status.type,
        message: props.status.message,
        messageID: props.status.message ? ids.statusMessageId : undefined,
      },
);

// ---- trigger 内容 / 图标 ----------------------------------------------------
function toVNodeContent(value: unknown): VNode | null {
  if (value == null || typeof value === 'boolean') return null;
  if (isVNode(value)) return value as VNode;
  if (Array.isArray(value)) return h(Fragment, value.map(toVNodeContent));
  if (typeof value === 'string' || typeof value === 'number') {
    return createTextVNode(String(value));
  }
  if (typeof value === 'function' || typeof value === 'object') {
    return h(value as Component);
  }
  return null;
}

const Rendered: FunctionalComponent<{content: unknown}> = componentProps =>
  toVNodeContent(componentProps.content);
Rendered.props = ['content'];

const startIconNode = computed<VNode | null>(() =>
  props.startIcon == null || typeof props.startIcon === 'boolean'
    ? null
    : (renderIconSlot(props.startIcon as never, {
        size: 'sm',
        color: 'secondary',
      }) as VNode),
);

// ---- 内容渲染（children 渲染函数 / 默认作用域插槽） --------------------------
const renderState = computed<ComplexSelectorRenderState>(() => ({
  isOpen: isOpen.value,
  isBusy: isBusy.value,
  triggerId: ids.triggerId,
  contentId: ids.contentId,
}));

async function commitValue(nextValue: Value): Promise<void> {
  if (props.isDisabled) return;
  const action = props.changeAction;
  emit('update:value', nextValue);
  emit('change', nextValue);
  if (!action) return;

  optimistic.value = {value: nextValue};
  pendingActions.value += 1;
  try {
    await action(nextValue);
  } finally {
    pendingActions.value -= 1;
    // Keep the latest optimistic choice visible through overlapping actions.
    if (pendingActions.value === 0) optimistic.value = null;
  }
}

function close(): void {
  hideSurface();
}

/** 内容容器：官方 `<div id={contentId} styles.content + contentXstyle>`。 */
const Content = defineComponent({
  name: 'ComplexSelectorContent',
  setup() {
    return () => {
      const slot = slots.default;
      const content: unknown[] = [];
      if (props.children) {
        content.push(
          toVNodeContent(
            props.children(currentValue.value, commitValue, close, renderState.value),
          ),
        );
      } else if (slot) {
        content.push(
          ...(slot({
            value: currentValue.value,
            onChange: commitValue,
            close,
            state: renderState.value,
          }) as unknown[]),
        );
      }
      return h(
        'div',
        {
          id: ids.contentId,
          ref: popupContentEl,
          class: 'astryx-complex-selector__content',
          style: toStyle(props.contentXstyle),
        },
        content as never,
      );
    };
  },
});

// ---- 锚点 / trigger refs ----------------------------------------------------
const anchorEl = shallowRef<HTMLElement | null>(null);
const triggerEl = shallowRef<HTMLElement | null>(null);
const popupContentEl = shallowRef<HTMLElement | null>(null);
useBusyAnnouncement(() => isBusy.value, () => t('@astryx.spinner.loading'), triggerEl);

function setAnchorEl(instance: unknown): void {
  anchorEl.value = resolveAnchor(instance);
}
function setTriggerEl(instance: unknown): void {
  triggerEl.value = resolveAnchor(instance);
}
const triggerCallbackRef = (instance: unknown): void => {
  setTriggerEl(instance);
  anchorEl.value = triggerEl.value;
};

// ---- 禁用原因 tooltip ------------------------------------------------------
// 官方 `useTooltip({placement:'above', isEnabled: showsDisabledMessage})`：
// 交互锚点是 trigger 按钮（官方把 interactionRef 合入 trigger ref），定位锚点
// 是控件盒（官方在 selectorContent 的 ref 回调里 positionRef(el)）；caller-
// trigger 模式下 anchorEl 已回落为 triggerEl，与官方「positionRef 未挂时回落
// 到 trigger」一致。
const disabledMessageTooltip = useTooltip({
  placement: 'above',
  get isEnabled() {
    return showsDisabledMessage.value;
  },
});
const disabledMessageId = disabledMessageTooltip.describedBy;
const DisabledMessageTooltip = () =>
  disabledMessageTooltip.renderTooltip(props.disabledMessage);
watch(
  [triggerEl, anchorEl],
  ([trigger, anchor]) => {
    disabledMessageTooltip.interactionRef(trigger);
    disabledMessageTooltip.positionRef(anchor ?? trigger);
  },
  {immediate: true, flush: 'post'},
);

const hasCallerTrigger = computed(() => props.renderTrigger != null || slots.trigger != null);

// ---- 打开 / 关闭 -----------------------------------------------------------
function showSurface(): void {
  if (props.isDisabled || isOpen.value) return;
  isOpen.value = true;
  emit('openChange', true);
}

function hideSurface(): void {
  if (!isOpen.value) return;
  const trigger = triggerEl.value;
  const popup = popupContentEl.value?.closest('.astryx-complex-selector__popup') ?? popupContentEl.value;
  isOpen.value = false;
  if (trigger && (hasCallerTrigger.value || isFocusLost(popup, trigger.ownerDocument))) {
    trigger.focus();
  }
  emit('openChange', false);
}

function handleSurfaceOpenChange(open: boolean): void {
  if (open) showSurface();
  else hideSurface();
}

// ---- 事件 ------------------------------------------------------------------
function swallowDisabled(event: Event): void {
  event.preventDefault();
  event.stopPropagation();
}

function handleTriggerClick(event: MouseEvent): void {
  if (props.isDisabled) {
    swallowDisabled(event);
    return;
  }
  props.onClick?.(event);
  if (event.defaultPrevented) return;
  if (isOpen.value) hideSurface();
  else showSurface();
}

function handleTriggerKeyDown(event: KeyboardEvent): void {
  if (!props.isDisabled && event.key === 'ArrowDown' && !isOpen.value) {
    event.preventDefault();
    showSurface();
  }
}

function callKeyDown(event: KeyboardEvent): void {
  const caller = props.onKeyDown ?? (attrs.onKeydown as ((event: KeyboardEvent) => void) | undefined);
  caller?.(event);
}

function handleBuiltInTriggerKeyDown(event: KeyboardEvent): void {
  handleTriggerKeyDown(event);
  if (!props.isDisabled) callKeyDown(event);
}

function handleCallerTriggerKeyDown(event: KeyboardEvent): void {
  handleTriggerKeyDown(event);
  if (!props.isDisabled && !event.defaultPrevented) callKeyDown(event);
}

function handleControlBoxClick(event: MouseEvent): void {
  if (props.isDisabled) {
    event.stopPropagation();
    return;
  }
  if (triggerEl.value?.contains(event.target as Node)) return;
  triggerEl.value?.click();
}

// ---- aria 连线 -------------------------------------------------------------
const callerAriaLabel = computed(() => attrs['aria-label'] as string | undefined);
const callerAriaLabelledBy = computed(() => attrs['aria-labelledby'] as string | undefined);
const callerAriaDescribedBy = computed(() => attrs['aria-describedby'] as string | undefined);
const callerAriaDisabled = computed(() => attrs['aria-disabled'] as 'true' | 'false' | undefined);
const triggerLabelledBy = computed(
  () => callerAriaLabelledBy.value ?? (callerAriaLabel.value != null ? undefined : ids.labelId),
);
const describedBy = computed(() => joinAriaIDs(
  callerAriaDescribedBy.value,
  props.description ? ids.descriptionId : null,
  effectiveStatusVariant.value === 'tooltip'
    ? hasStatusTooltip.value ? statusTooltipId : null
    : props.status?.message ? ids.statusMessageId : null,
  showsDisabledMessage.value ? disabledMessageId : null,
));

// ---- 根元素 / button attrs -------------------------------------------------
const buttonAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    className: _className,
    xstyle: _xstyle,
    id: _id,
    onClick: _onClick,
    onKeyDown: _onKeyDown,
    onKeydown: _onKeydown,
    'aria-describedby': _ad,
    'aria-labelledby': _al,
    ...rest
  } = attrs;
  return withholdCallerHandlers(rest, props.isDisabled);
});

const rootBindings = computed(() => ({
  ...pressable,
  ...themeProps('complex-selector', {
    variant: props.variant,
    size: props.size,
    status: props.status?.type ?? null,
  }),
}));

const rootClasses = computed(() => [
  // 官方 `stylex.props(inputWrapperStyles.base, styles.triggerContainer, …, isDisabled && inputWrapperStyles.disabled, …)`：
  // 只组合 base 与 disabled，**没有** size/textField/status 边框类（ComplexSelector 的
  // 状态边框由 Field 的状态消息承担，不落在控件盒上）。
  inputWrapperStyles.base,
  props.isDisabled ? inputWrapperStyles.disabled : null,
  // 基础稳定类由 themeProps('complex-selector') 提供（见 rootBindings），此处不重复。
  props.isDisabled ? 'astryx-complex-selector--disabled' : null,
  props.triggerLabel == null ? 'astryx-complex-selector--placeholder' : null,
  props.variant === 'secondary' ? 'astryx-complex-selector--secondary' : null,
  props.variant === 'ghost' ? 'astryx-complex-selector--ghost' : null,
  props.controlClassName,
]);

// ---- renderTrigger 模式 props ----------------------------------------------
const renderTriggerProps = computed<ComplexSelectorRenderTriggerProps>(() => ({
  ...buttonAttrs.value,
  ...(callerTestId.value != null ? {'data-testid': callerTestId.value} : {}),
  ...(callerAriaLabelledBy.value != null ? {'aria-labelledby': callerAriaLabelledBy.value} : {}),
  ref: triggerCallbackRef,
  id: ids.triggerId,
  onClick: event => {
    if (props.isDisabled) {
      event?.preventDefault?.();
      event?.stopPropagation?.();
      return;
    }
    if (event?.defaultPrevented) return;
    if (isOpen.value) hideSurface();
    else showSurface();
    if (event) props.onClick?.(event as MouseEvent);
  },
  onKeyDown: handleCallerTriggerKeyDown,
  onKeydown: handleCallerTriggerKeyDown,
  role: 'combobox',
  'aria-haspopup': 'dialog',
  'aria-expanded': isOpen.value,
  'aria-controls': ids.contentId,
  'aria-busy': isBusy.value || undefined,
  'aria-required': isEffectivelyRequired.value ? 'true' : undefined,
  'aria-disabled': props.isDisabled ? 'true' : undefined,
  'aria-label':
    callerAriaLabel.value ?? (callerAriaLabelledBy.value != null ? undefined : props.label),
  'aria-describedby': joinAriaIDs(callerAriaDescribedBy.value, showsDisabledMessage.value ? disabledMessageId : null),
}));

const renderTriggerNode = computed<VNode | null>(() => {
  if (props.renderTrigger == null) return null;
  return toVNodeContent(props.renderTrigger(renderTriggerProps.value));
});

const slots = defineSlots<{
  default?: (args: {
    value: Value;
    onChange: (value: Value) => void;
    close: () => void;
    state: ComplexSelectorRenderState;
  }) => unknown;
  trigger?: (props: ComplexSelectorRenderTriggerProps) => unknown;
  'trigger-label'?: () => unknown;
}>();

useDevWarning(
  'ComplexSelector',
  '`container*` and `control*` styling props have no effect with a custom trigger. Style the control you render instead.',
  () => (props.renderTrigger != null || slots.trigger != null) && (
    props.containerXstyle != null || props.containerClassName != null || props.containerStyle != null ||
    props.controlXstyle != null || props.controlClassName != null || props.controlStyle != null
  ),
);

// ---- expose -----------------------------------------------------------------
const handle: ComplexSelectorHandle = {
  open: showSurface,
  close: hideSurface,
  toggle: () => {
    if (props.isDisabled) return;
    if (isOpen.value) hideSurface();
    else showSurface();
  },
  isOpen: () => isOpen.value,
};

onMounted(() => {
  watch(() => props.handleRef, (target, _previous, onCleanup) => {
    if (!target) return;
    const assign = mergeRefs(target);
    assign(handle);
    onCleanup(() => assign(null));
  }, {immediate: true, flush: 'post'});
});

defineExpose({el: triggerEl, ...handle});

</script>

<style>
@layer astryx-base {
  .astryx-complex-selector__status-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    border-radius: var(--radius-element);
    cursor: pointer;
  }
  /* 官方 ComplexSelector.tsx styles 逐条翻译（17 个 style key）。
   *
   * 级联顺序：官方用 `stylex.props(inputWrapperStyles.base, styles.triggerContainer, …)`
   * 把共享的控件盒 base 与本组件 styles 组合，StyleX 在编译期让「后出现的 style 对象」
   * 覆盖先出现的（padding / border / background / transition 等）。本项目的 SFC CSS 与
   * Field 的 `.astryx-field-input__box` 同属 `@layer astryx-base`，且装配时 Field 在后，
   * 单类选择器会让 base 反过来压过组件声明。因此凡与 base 冲突的声明都用
   * 「组件类 + `astryx-field-input__box`」复合选择器，复刻 StyleX 的覆盖方向；
   * 不冲突的声明仍用单类，保持可读。 */

  /* ---- statusTip --------------------------------------------------------- */
  .astryx-complex-selector__status-tip {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
  }

  /* ---- triggerContainer -------------------------------------------------- */
  .astryx-complex-selector.astryx-field-input__box {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-2);
    width: 100%;
    padding-block: var(--spacing-2);
    padding-inline: var(--spacing-3);
    font-family: var(--font-family-body);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    color: var(--color-text-primary);
    cursor: pointer;
    /* 官方 focusOutlineStyles.focusWithinCombobox 的 default 分支：
     * outline-width 0 / outline-style none / outline-offset 0（键盘环见下面的 :has 规则）。 */
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }
  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-complex-selector.astryx-field-input__box {
        font-size: max(1rem, var(--text-label-size));
      }
    }
  }
  /* 官方 focusWithinCombobox：环只由触发器（role=combobox）自己的 :focus-visible 点亮，
   * 状态 info-tip 等兄弟控件各自成环，控件盒不重复画。 */
  .astryx-complex-selector.astryx-field-input__box:has(
      > [role='combobox']:focus-visible
    ) {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }
  .astryx-complex-selector__popup {
    min-width: min(anchor-size(width), calc(100vi - calc(max(var(--spacing-4), env(safe-area-inset-left, 0px)) + var(--astryx-layer-inset-inline-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-right, 0px)) + var(--astryx-layer-inset-inline-end, 0px))));
    min-width: min(anchor-size(width), calc(100vw - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-inline-start, 0px) - var(--astryx-layer-inset-inline-end, 0px)));
    min-width: anchor-size(width);
  }

  /* ---- trigger ----------------------------------------------------------- */
  .astryx-complex-selector__trigger {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-2);
    flex-grow: 1;
    flex-shrink: 1;
    flex-basis: 0;
    min-width: 0;
    padding: 0;
    margin: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
    color: inherit;
    cursor: pointer;
    outline: none;
    border-radius: var(--radius-element);
  }
  .astryx-complex-selector__trigger:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* ---- triggerText / placeholder ----------------------------------------- */
  .astryx-complex-selector__text {
    flex-grow: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: start;
  }
  .astryx-complex-selector--placeholder.astryx-field-input__box {
    color: var(--color-text-secondary);
  }

  /* ---- triggerGhost / triggerSecondary / triggerGhostDisabled ------------
   * 这些 style 对象在官方 `stylex.props(...)` 里排在 inputWrapperStyles.base 之后，
   * border-width / background-color / transition-property 必须压过 base，故用复合选择器。 */
  .astryx-complex-selector--ghost.astryx-field-input__box {
    --_astryx-press-scale: initial;
    width: auto;
    border-width: 0;
    background-color: transparent;
    box-shadow: none;
    font-weight: var(--font-weight-medium);
    transition-property: background-image, background-color, color, opacity, transform;
    transform: scale(1);
  }
  @media (hover: hover) {
    .astryx-complex-selector--ghost.astryx-field-input__box:hover:not(
        :focus-within
      ):where(:not(:disabled, [aria-disabled='true'])) {
      box-shadow: none;
    }
  }
  .astryx-complex-selector--ghost.astryx-field-input__box:focus-within {
    box-shadow: none;
  }
  .astryx-complex-selector--ghost[data-astryx-press='on']:not(:has([aria-expanded='true'])) {
    transform: scale(var(--_astryx-press-scale, 0.98));
  }
  .astryx-complex-selector--ghost:active:not(:has([aria-expanded='true'])) {
    transform: scale(var(--_astryx-press-scale, 0.98));
  }
  @media (pointer: coarse) {
    .astryx-complex-selector--ghost:active:not(:has([aria-expanded='true'])) {
      transform: scale(1);
    }
  }
  .astryx-complex-selector--ghost:has([aria-expanded='true']) {
    transition-property: background-image, background-color, color, opacity;
  }

  .astryx-complex-selector--secondary.astryx-field-input__box {
    --_astryx-press-scale: initial;
    border-width: 0;
    background-color: var(--color-neutral);
    box-shadow: none;
    font-weight: var(--font-weight-medium);
    transition-property: background-image, background-color, color, opacity, transform;
    transform: scale(1);
  }
  @media (hover: hover) {
    .astryx-complex-selector--secondary.astryx-field-input__box:hover:not(
        :focus-within
      ):where(:not(:disabled, [aria-disabled='true'])) {
      box-shadow: none;
    }
  }
  .astryx-complex-selector--secondary.astryx-field-input__box:focus-within {
    box-shadow: none;
  }
  .astryx-complex-selector--secondary[data-astryx-press='on']:not(:has([aria-expanded='true'])) {
    transform: scale(var(--_astryx-press-scale, 0.98));
  }
  .astryx-complex-selector--secondary:active:not(:has([aria-expanded='true'])) {
    transform: scale(var(--_astryx-press-scale, 0.98));
  }
  @media (pointer: coarse) {
    .astryx-complex-selector--secondary:active:not(:has([aria-expanded='true'])) {
      transform: scale(1);
    }
  }
  .astryx-complex-selector--secondary:has([aria-expanded='true']) {
    transition-property: background-image, background-color, color, opacity;
  }

  /* 官方 `variant !== 'input' && isDisabled && styles.triggerGhostDisabled`：
   * 非 input 变体禁用后不再有按压位移/背景图（secondary 同样适用）。 */
  .astryx-complex-selector--ghost.astryx-complex-selector--disabled,
  .astryx-complex-selector--secondary.astryx-complex-selector--disabled {
    background-image: none;
    transform: none;
  }
  .astryx-complex-selector--ghost.astryx-complex-selector--disabled:active,
  .astryx-complex-selector--secondary.astryx-complex-selector--disabled:active {
    transform: none;
  }
  .astryx-complex-selector--ghost.astryx-complex-selector--disabled[data-astryx-press='on'],
  .astryx-complex-selector--secondary.astryx-complex-selector--disabled[data-astryx-press='on'] {
    transform: none;
  }

  /* ---- triggerIcon / rotation / open ------------------------------------ */
  .astryx-complex-selector__trigger-icon {
    flex-shrink: 0;
  }
  .astryx-complex-selector__trigger-icon {
    transition-property: transform;
    transition-duration: var(--duration-fast);
    transition-duration: 0;
    transition-timing-function: var(--ease-standard);
    transform-origin: center;
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-complex-selector__trigger-icon {
      transition-duration: 0s;
    }
  }
  .astryx-complex-selector__trigger-icon--open {
    transform: rotate(180deg);
  }

  /* ---- content ----------------------------------------------------------- */
  .astryx-complex-selector__content {
    box-sizing: border-box;
    max-height: min(480px, min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
    max-height: min(480px, min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
    overflow: auto;
    padding: var(--spacing-3);
  }

  /* ---- size（height token） ---------------------------------------------- */
  .astryx-complex-selector[data-size='sm'] {
    height: var(--size-element-sm);
  }
  .astryx-complex-selector[data-size='md'] {
    height: var(--size-element-md);
  }
  .astryx-complex-selector[data-size='lg'] {
    height: var(--size-element-lg);
  }

  /* ---- disabled ---------------------------------------------------------- */
  .astryx-complex-selector--disabled.astryx-field-input__box {
    cursor: default;
  }
}
</style>
