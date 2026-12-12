<template>
  <ButtonRoot :has-layer="hasTooltipLayer" :stable-shape="stableRootShape">
    <component
      :is="rootTag"
      :ref="setRootEl"
      v-bind="rootAttrs"
      :class="[rootClass, props.className, $attrs.class]"
      @click="handleClick"
      @keydown="handleKeyDown"
      @focus="handleCutLabelFocus"
      @blur="handleCutLabelBlur"
      @pointerdown="handleCutLabelPointerDown">
      <span v-if="isLoadingState" class="astryx-button__spinner" :class="{'astryx-button__spinner--delayed': delaySpinner}" aria-hidden="true">
        <Spinner size="sm" shade="inherit" />
      </span>
      <span
        class="astryx-button__content"
        :class="{
          'astryx-button__content--hit-area': hasHitArea,
          'astryx-button__content--loading': isLoadingState && !delaySpinner,
          'astryx-button__content--loading-delayed': isLoadingState && delaySpinner,
        }"
        :aria-hidden="isLoadingState ? 'true' : undefined">
        <span v-if="hasIcon" class="astryx-button__icon" :class="`astryx-button__icon--${iconSize}`">
          <IconDefaultSizeProvider :value="iconSize">
            <slot name="icon">
              <component :is="iconComponent" v-if="iconComponent" />
              <template v-else-if="iconText != null">{{ iconText }}</template>
            </slot>
          </IconDefaultSizeProvider>
        </span>
        <span v-if="!isIconOnly" ref="labelEl" class="astryx-button__label astryx-text__page-align"
          :dir="cutTextDirection(plainSlotText(slots.default?.(), label))">
          <slot>{{ label }}</slot>
        </span>
        <span v-if="!isIconOnly && hasEndContent" class="astryx-button__end-content">
          <slot name="end-content">
            <component :is="endContentComponent" v-if="endContentComponent" />
            <template v-else-if="endContentText != null">{{ endContentText }}</template>
          </slot>
        </span>
      </span>
      <!-- 官方 VisuallyHidden role="status" aria-live="polite"：loading 播报区 -->
      <VisuallyHidden role="status" aria-live="polite">{{ liveRegionText }}</VisuallyHidden>
      <Teleport
        v-if="canShowCutLabel && cutLabelText != null && rootEl && rootEl.parentNode"
        :to="rootEl.parentNode">
        <CutTextTooltip :anchor="rootEl" :content="cutLabelText" @hide="cutLabel.hide" />
      </Teleport>
    </component>
    <template #layer>
      <TooltipLayer />
    </template>
  </ButtonRoot>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Button/Button.tsx（1247 行）+ buttonHitArea.ts

/**
 * @file Button.vue
 * @input props: label / variant / size / elevation / isDisabled / isLoading /
 *   isInterruptible / clickAction / icon / isIconOnly / width / endContent /
 *   tooltip / href / as / target / rel / type / name / value / form / xstyle
 *   slots: default（children）/ icon / end-content
 * @output 与官方 SSR 同构的按钮：`<button>` 或 `<a>`（href 且非禁用时）/
 *   自定义链接组件；稳定类名 `.astryx-button` + data-variant / data-size /
 *   data-elevation；hover/press overlay、`data-astryx-press` 按压层、
 *   focus ring、loading spinner、`role=status` 播报区；`tooltip` 的
 *   `aria-describedby`（悬空层 id）+ 惰性 `<template>` 哨兵。
 * @position Button 家族核心实现；IconButton / ToggleButton / Banner 内置控件等均包装它。
 *
 * 行为逐条对齐官方：
 * - 禁用 = `aria-disabled`（**从不写原生 disabled**），click 被拦截并
 *   preventDefault + stopPropagation；禁用时 Enter/Space 被 preventDefault，
 *   其余按键仍交给调用方；
 * - loading = `aria-busy` + spinner + 内容隐藏；busy-only 不夺焦点（只有
 *   isDisabled / 组禁用才降 opacity）；
 * - `href` 且非真正禁用 → `<a>`；真正禁用时回退 `<button>`；
 * - `clickAction` 用 ref 去重（isInterruptible 时不去重），异步期间 isPending
 *   驱动 loading；`isInterruptible` 时 loading 延迟 spinner；
 * - 初始就是 loading 时，播报区先挂载为空、下一帧才写入 "Loading"
 *   （屏幕阅读器会跳过「挂载即有内容」的 live region）；
 * - `tooltip` 通过 useTooltip 复用 Tooltip/Layer 子系统：SSR 输出
 *   `aria-describedby` + 惰性 `<template>` 哨兵（与官方 useTooltip 的 context 层
 *   逐字符同形），客户端挂载后悬停/聚焦渲染真实提示表面；tooltip 与可访问名完全
 *   相同时不输出 aria-describedby（官方 isTooltipName）。
 *
 * 组内按钮由共享 tracker 处理触摸，菜单触发器继续独立处理。
 */

import {cutTextDirection, plainSlotText} from '../../utils/textDirection';
import {useSize} from '../SizeContext';
import {computed, inject, onBeforeUnmount, onMounted, ref, shallowRef, useAttrs, useSlots, watch, type CSSProperties, type Component, type VNode} from 'vue';
import {cx, toStyle, themeProps, type XStyle} from '../../utils';
import {isHTMLElement, useIsHydrating, usePressFeedback} from '../../composables';
import {PressGroupBandContext, PressGroupContext} from '../../composables/pressGroupContext';
import {pressGroupItemProps} from '../../utils/pressGroupItem';
import {CutTextTooltip, useCutTextOnKeyboardFocus} from '../../composables/useCutTextOnKeyboardFocus';
import {useHitAreaWatch} from '../../composables/useTouchHitArea';
import {useButtonHitAreaOptions} from '../../composables/buttonHitArea';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Button/Button.generated';
import {useButtonGroup} from '../ButtonGroup';
import {IconDefaultSizeProvider} from '../Icon/IconDefaultSizeContext';
import {useInputGroupContext, useInputGroupInternal} from '../InputGroup/InputGroupContext';
import {groupStyles as inputGroupStyles, inputGroupItemProps} from '../InputGroup/groupStyles';
import {Spinner} from '../Spinner';
import {inject as injectContext} from 'vue';
import {buttonTooltipInName} from './buttonTooltipInName';
import {useTooltipInternal} from '../Tooltip/useTooltip';
import {VisuallyHidden} from '../VisuallyHidden';
import {useLinkComponent} from '../Link';
import {ButtonRoot} from './ButtonRoot';
import type {ButtonProps} from './Button.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxButton', inheritAttrs: false});

const props = withDefaults(defineProps<ButtonProps>(), {
  type: 'button',
  variant: 'secondary',
  size: undefined,
  elevation: 'none',
  isDisabled: false,
  isLoading: false,
  isInterruptible: false,
  isIconOnly: false,
  icon: undefined,
  endContent: undefined,
});

const slots = useSlots();
const attrs = useAttrs();
const t = useComponentTranslator();

// ---------------------------------------------------------------------------
// 组上下文 / 尺寸（官方 useButtonGroup + useSize）
// ---------------------------------------------------------------------------
const buttonGroup = useButtonGroup();
const inputGroup = useInputGroupContext();
const inputGroupState = useInputGroupInternal();
const isInputGroupAddon = computed(() => inputGroup.value != null && buttonGroup == null);
const groupPointers = inject(PressGroupContext, null);
const groupDrawsBand = inject(PressGroupBandContext, null);
const MENU_POPUPS = new Set(['true', 'menu', 'listbox']);
const groupItemProps = computed(() => {
  const pointers = groupPointers?.value;
  return pointers != null && !MENU_POPUPS.has(String(attrs['aria-haspopup']))
    ? pressGroupItemProps(pointers)
    : undefined;
});
const size = useSize(() => props.size, 'md');
/** 官方 iconSizeByButtonSize = {sm:'sm', md:'sm', lg:'md'}。 */
const iconSize = computed(() => (size.value === 'lg' ? 'md' : 'sm'));

const isHydrating = useIsHydrating();
const pressable = usePressFeedback();

// ---------------------------------------------------------------------------
// loading / 禁用状态（官方逐条对齐）
// ---------------------------------------------------------------------------
const isPending = ref(false);
const actionInFlight = ref(false);
const isLoadingState = computed(() => props.isLoading || isPending.value);
/** 官方 delaySpinner = isPending || isInterruptible。 */
const delaySpinner = computed(() => isPending.value || props.isInterruptible);
const isTrueDisabled = computed(() => props.isDisabled || buttonGroup?.isDisabled === true || inputGroupState.isDisabled);
/** 官方 hasHitArea = buttonGroup == null && !groupDrawsBand && !buttonDisabled。 */
const hasHitArea = computed(
  () => buttonGroup == null && !groupDrawsBand?.value && !buttonDisabled.value,
);
/** busy-only：loading 导致不可再点，但不是真正 disabled（不夺焦点/不降透明度）。 */
const isBusyOnlyDisabled = computed(
  () => !isTrueDisabled.value && isLoadingState.value && !props.isInterruptible,
);
const buttonDisabled = computed(
  () => isTrueDisabled.value || isBusyOnlyDisabled.value,
);

/**
 * loading 播报区「先空后填」：初始就 loading 时，首帧渲染空区域，挂载后下一帧
 * 才写入文案（官方 useEffect + requestAnimationFrame）。
 */
const isLiveRegionReady = ref(!isLoadingState.value);
let liveRegionFrame = 0;
onMounted(() => {
  if (isLiveRegionReady.value || typeof requestAnimationFrame !== 'function') {
    isLiveRegionReady.value = true;
    return;
  }
  liveRegionFrame = requestAnimationFrame(() => {
    isLiveRegionReady.value = true;
  });
});
onBeforeUnmount(() => {
  if (liveRegionFrame !== 0 && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(liveRegionFrame);
  }
});
const liveRegionText = computed(() =>
  isLoadingState.value && isLiveRegionReady.value ? t('@astryx.button.loading') : '',
);

// ---------------------------------------------------------------------------
// 链接多态（官方 useLinkComponent(as)）
// ---------------------------------------------------------------------------
const renderAsLink = computed(() => props.href != null && !isTrueDisabled.value);
const linkComponent = useLinkComponent(computed(() => props.as));
const rootTag = computed(() =>
  renderAsLink.value ? linkComponent.value : 'button',
);
const renderedType = computed(() =>
  buttonDisabled.value &&
  isHydrating.value &&
  (props.type === 'submit' || props.type === 'reset')
    ? 'button'
    : props.type,
);

// ---------------------------------------------------------------------------
// icon / endContent / children 的可渲染判定（官方 isRenderable）
// ---------------------------------------------------------------------------
function isRenderable(node: unknown): boolean {
  return node != null && typeof node !== 'boolean' && node !== '';
}
const hasIcon = computed(() => slots.icon != null || isRenderable(props.icon));
const hasEndContent = computed(
  () => slots['end-content'] != null || isRenderable(props.endContent),
);
function contentComponent(node: unknown): Component | VNode | null {
  return typeof node === 'object' && node !== null
    ? (node as Component | VNode)
    : null;
}
function contentText(node: unknown): string | number | null {
  return typeof node === 'string' || typeof node === 'number' ? node : null;
}
const iconComponent = computed(() => contentComponent(props.icon));
const iconText = computed(() => contentText(props.icon));
const endContentComponent = computed(() => contentComponent(props.endContent));
const endContentText = computed(() => contentText(props.endContent));

/** 默认插槽内容是否恰好等于 label（官方 `children !== label` 的等价判定）。 */
function slotEqualsLabel(): boolean {
  const slot = slots.default;
  if (slot == null) return false;
  const nodes = (slot() as unknown[]).filter(node => {
    if (typeof node === 'string') return node.trim() !== '';
    if (typeof node === 'number') return true;
    return node != null;
  });
  if (nodes.length !== 1) return false;
  const only = nodes[0];
  if (typeof only === 'string') return only === props.label;
  if (typeof only === 'number') return String(only) === props.label;
  const vnode = only as VNode;
  // 单个文本 VNode：`Text` 的 symbol 是 `Symbol.for('v-txt')`。
  if (vnode.type !== Symbol.for('v-txt')) return false;
  const text = vnode.children;
  return typeof text === 'string' ? text === props.label : false;
}

// ---------------------------------------------------------------------------
// aria-label（官方 needsAriaLabel 三条来源）
// ---------------------------------------------------------------------------
const ariaLabelNeeded = computed(
  () =>
    (props.isIconOnly && props.label !== '') ||
    (isLoadingState.value && !props.isIconOnly) ||
    (slots.default != null && !slotEqualsLabel()),
);

// ---------------------------------------------------------------------------
// tooltip 注入（官方 useTooltip + describedByProp + renderTooltip）
// ---------------------------------------------------------------------------
const callerAttrs = computed(() => attrs as Record<string, unknown>);
function callerAttrString(name: string): string | undefined {
  const value = callerAttrs.value[name];
  return typeof value === 'string' ? value : undefined;
}

// As in Button.tsx, the hook handles interaction, while Button alone owns
// aria-describedby. The Tooltip wrapper would append its id on mount even
// when the tooltip repeats the accessible name.
const inName = injectContext(buttonTooltipInName, false);
const tooltipHook = useTooltipInternal({
  describes: () => !isTooltipName.value,
  placement: 'above',
  get isEnabled() { return props.tooltip != null; },
});
const TooltipLayer = () => tooltipHook.renderTooltip(props.tooltip);

function isVNodeValue(value: unknown): value is VNode {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as {'__v_isVNode'?: unknown})['__v_isVNode'] === true
  );
}

/** 组件的显示名（SFC `defineOptions({name})` 与编译期 `__name` 都认）。 */
function componentNameOf(type: unknown): string | undefined {
  if (type == null || (typeof type !== 'object' && typeof type !== 'function')) {
    return undefined;
  }
  const record = type as {name?: unknown; __name?: unknown};
  const name = record.name ?? record.__name;
  return typeof name === 'string' ? name : undefined;
}

/** 是否为 `../Icon` 的 AstryxIcon（官方 `node.type !== Icon` 的等价判定）。 */
function isAstryxIcon(type: unknown): boolean {
  return componentNameOf(type) === 'AstryxIcon';
}

/**
 * 官方 `addsNoName(node)`：不渲染、或是没有 `label` 的 Icon 时，节点不向可访问名
 * 添加文本。Vue 侧 `icon` / `endContent` 可能是 VNode（如 Banner 内部 `h(Icon, …)`），
 * 也可能是组件定义或普通字符串。
 */
function addsNoName(node: unknown): boolean {
  if (!isRenderable(node)) return true;
  const type = isVNodeValue(node) ? node.type : node;
  if (!isAstryxIcon(type)) return false;
  if (!isVNodeValue(node)) return true;
  const label = (node.props as Record<string, unknown> | null)?.label;
  return !(typeof label === 'string' && label.trim() !== '');
}

/**
 * 官方 `accessibleName`：props 决定的可访问名。若调用方用 `aria-labelledby` 指认
 * 名称、或 icon / endContent 可能自带文本，则这里不可知（undefined）。
 * 插槽形式的 icon / endContent 无法静态判定内容，按「会加名字」保守处理
 * （仅影响「tooltip 与可访问名完全相同」这一分支是否输出 aria-describedby）。
 */
const accessibleName = computed<string | undefined>(() => {
  if (callerAttrString('aria-labelledby') != null) return undefined;
  if (ariaLabelNeeded.value) return props.label;
  const callerAriaLabel = callerAttrString('aria-label');
  if (callerAriaLabel != null) return callerAriaLabel;
  const iconDecorative = slots.icon == null && addsNoName(props.icon);
  const endContentDecorative =
    slots['end-content'] == null && addsNoName(props.endContent);
  return iconDecorative && endContentDecorative ? props.label : undefined;
});

/** 官方 `isTooltipName`：tooltip 重复可访问名时不重复播报，也不输出 aria-describedby。 */
const isTooltipName = computed(
  () =>
    props.tooltip != null &&
    accessibleName.value != null &&
    (inName ? accessibleName.value.includes(props.tooltip.trim())
      : props.tooltip.trim() === accessibleName.value.trim()),
);

/** 官方 `describedByProp`：调用方 aria-describedby 在前，tooltip 层 id 在后。 */
const describedBy = computed<string | undefined>(() => {
  if (props.tooltip == null || isTooltipName.value) return undefined;
  return (
    [callerAttrString('aria-describedby'), tooltipHook.describedBy]
      .filter(Boolean)
      .join(' ') || undefined
  );
});

/** 官方 `{tooltip ? tooltipHook.renderTooltip(tooltip) : null}` 的 truthiness。 */
const hasTooltipLayer = computed(() => Boolean(props.tooltip));

/**
 * 根形态稳定化：官方 Button 永远返回 Fragment，tooltip 增删只增删兄弟哨兵、按钮元素
 * 不重建。Vue 侧为了「无 tooltip 时保持单根」用 ButtonRoot 动态切换根形态，一旦本次
 * 挂载渲染过 tooltip 层就保持 Fragment，避免 tooltip 运行时增删导致按钮 DOM/焦点重建。
 */
const stableRootShape = ref(hasTooltipLayer.value);
watch(hasTooltipLayer, next => {
  if (next) stableRootShape.value = true;
});

// ---------------------------------------------------------------------------
// 事件（官方 handleClick / handleKeyDown）
// ---------------------------------------------------------------------------
const callerKeyDown = computed(() => {
  const map = attrs as Record<string, unknown>;
  function buildHandler(handlers: Array<((event: KeyboardEvent) => void) | undefined>) {
    const list = handlers.filter((handler): handler is (event: KeyboardEvent) => void => typeof handler === 'function');
    if (list.length === 0) return undefined;
    return (event: KeyboardEvent) => {
      for (const handler of list) handler(event);
    };
  }
  return buildHandler([
    map['onKeydown'] as ((event: KeyboardEvent) => void) | undefined,
    map['onKeyDown'] as ((event: KeyboardEvent) => void) | undefined,
  ]);
});
const callerBusy = computed(() => {
  const value = (attrs as Record<string, unknown>)['aria-busy'];
  return value === 'true' || value === true;
});
const callerDisabled = computed(() => {
  const value = (attrs as Record<string, unknown>)['aria-disabled'];
  return value === 'true' || value === true;
});

function handleClick(event: MouseEvent): void {
  if (
    buttonDisabled.value ||
    (actionInFlight.value && !props.isInterruptible)
  ) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  props.onClick?.(event);
  if (props.clickAction != null && !event.defaultPrevented) {
    const action = props.clickAction;
    actionInFlight.value = true;
    void (async () => {
      isPending.value = true;
      try {
        await action(event);
      } finally {
        actionInFlight.value = false;
        isPending.value = false;
      }
    })();
  }
}

function handleKeyDown(event: KeyboardEvent): void {
  if (buttonDisabled.value) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      return;
    }
  }
  callerKeyDown.value?.(event);
}

// ---------------------------------------------------------------------------
// 根元素属性
// ---------------------------------------------------------------------------
const themed = computed(() =>
  themeProps('button', {
    variant: props.variant,
    size: size.value,
    elevation: buttonGroup != null ? 'none' : props.elevation,
  }),
);
const themedData = computed(() => {
  const {class: _class, ...data} = themed.value;
  return data as Record<string, string | undefined>;
});

/** 调用方 attrs（去掉 class/style 与需要自己处理的键盘监听）。 */
const callerRestAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    onKeydown: _onKeydown,
    onKeyDown: _onKeyDown2,
    ...rest
  } = attrs as Record<string, unknown>;
  return rest;
});

const rootAttrs = computed(() => {
  const out: Record<string, unknown> = {};
  if (renderAsLink.value) {
    out['href'] = props.href;
    if (props.target != null) out['target'] = props.target;
    if (props.rel != null) out['rel'] = props.rel;
  } else {
    out['type'] = renderedType.value;
  }
  if (!isTrueDisabled.value && props.name != null) out['name'] = props.name;
  if (props.value != null) out['value'] = props.value;
  if (props.form != null) out['form'] = props.form;

  if (isInputGroupAddon.value) Object.assign(out, inputGroupItemProps);
  Object.assign(out, themedData.value);
  Object.assign(out, callerRestAttrs.value);
  if (ariaLabelNeeded.value) out['aria-label'] = props.label;
  // 官方 {...ariaLabelProp} {...describedByProp}：tooltip 的 composed 值覆盖调用方值。
  if (describedBy.value != null) out['aria-describedby'] = describedBy.value;
  if (props.variant === 'ghost') out['data-astryx-edge-comp'] = '';
  out['aria-busy'] = isLoadingState.value || callerBusy.value || undefined;
  out['aria-disabled'] = buttonDisabled.value || callerDisabled.value || undefined;
  Object.assign(out, pressable);
  Object.assign(out, groupItemProps.value);
  // 官方把 style（合并 xstyle）挂在根元素；undefined 时不输出空 style。
  const style = rootStyle.value;
  if (style != null) out['style'] = style;
  return out;
});

const rootClass = computed(() =>
  cx(
    themed.value.class,
    props.isIconOnly && 'astryx-button--icon-only',
    isTrueDisabled.value && 'astryx-button--true-disabled',
    renderAsLink.value && 'astryx-button--link',
    buttonGroup != null && 'astryx-button--grouped',
    buttonGroup != null &&
      `astryx-button--group-${buttonGroup.orientation}`,
    isInputGroupAddon.value && inputGroupStyles.buttonAddon,
    buttonGroup == null && (groupItemProps.value != null ? 'astryx-button--group-tracked' : 'astryx-button--pressable'),
    groupItemProps.value != null && 'astryx-button--group-track-overlay',
    props.width != null && 'astryx-button--sized',
  ),
);

/**
 * 官方 dynamicStyles.width 编译为「动态类 + 内联 CSS 变量」（StyleX 动态样式）：
 * 类规则 `width: var(--x-width)`，元素内联 `--x-width: <value>`。Vue 版按 ADR-4
 * 用可读变量名 `--astryx-button-width` 复刻同一形态（parity:dom 的归一化器会忽略
 * 变量名差异、只比较数量与值）。
 */
const widthStyle = computed<CSSProperties | undefined>(() =>
  props.width != null
    ? ({'--astryx-button-width': typeof props.width === 'number' ? `${props.width}px` : String(props.width)} as CSSProperties)
    : undefined,
);
const rootStyle = computed(() =>
  toStyle(widthStyle.value, attrs.style as XStyle, props.xstyle),
);

// ---------------------------------------------------------------------------
// ref 转发（官方 React ref → 根元素；Vue 暴露 el + focus/blur）
// ---------------------------------------------------------------------------
const rootEl = shallowRef<HTMLElement | null>(null);
watch([rootEl, () => props.tooltip != null], ([element, enabled]) => {
  tooltipHook.ref(enabled ? element : null);
}, {flush: 'post'});
const labelEl = shallowRef<HTMLSpanElement | null>(null);
const canShowCutLabel = computed(() => !props.isIconOnly && props.tooltip == null);
const cutLabel = useCutTextOnKeyboardFocus({
  anchorRef: rootEl,
  measureRef: labelEl,
  isEnabled: () => canShowCutLabel.value,
  isSuppressed: anchor => {
    const ids = anchor.getAttribute('aria-describedby')?.split(/\s+/) ?? [];
    return ids.some(id => {
      const description = id === '' ? null : anchor.ownerDocument.getElementById(id);
      return description != null && (description.closest('[role="tooltip"]') != null ||
        description.hasAttribute('data-astryx-tooltip-description'));
    });
  },
});
const cutLabelText = cutLabel.cutText;

function handleCutLabelFocus(event: FocusEvent) {
  if (!event.defaultPrevented) cutLabel.onFocus(event);
}

function handleCutLabelBlur(event: FocusEvent) {
  if (!event.defaultPrevented) cutLabel.onBlur(event);
}

function handleCutLabelPointerDown(event: PointerEvent) {
  if (!event.defaultPrevented) cutLabel.onPointerDown();
}
function setRootEl(el: unknown): void {
  if (isHTMLElement(el)) {
    rootEl.value = el;
    return;
  }
  if (el != null && typeof el === 'object' && '$el' in el) {
    const inner = (el as {$el?: unknown}).$el;
    rootEl.value = isHTMLElement(inner) ? inner : null;
    return;
  }
  rootEl.value = null;
}
// 官方 `useTouchHitArea(hasHitArea, use(ButtonHitAreaContext))`：测量绑在根元素
// 上；insets 以自定义属性写到根、由内容包装层的 `::after` 带读取（CSS 已就位）。
// InputClearButton 经 ButtonHitAreaContext 提供自己的 growth（见
// composables/buttonHitArea.ts）。
const hitAreaOptions = useButtonHitAreaOptions();
useHitAreaWatch(rootEl, hasHitArea, hitAreaOptions);
defineExpose({
  el: rootEl,
  focus: () => rootEl.value?.focus(),
  blur: () => rootEl.value?.blur(),
});
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * Button.tsx styles.base —— 逐条照抄官方 stylex.create
   * ======================================================================== */
  .astryx-button {
    /* 官方 focusOutlineStyles.focusVisible（共享模块，组合在最前） */
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
    /* 官方 styles.base */
    --button-focus-offset: var(--focus-outline-offset);
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--spacing-2);
    padding-block: var(--spacing-2);
    padding-inline: var(--spacing-3);
    border-width: 0;
    border-style: none;
    border-radius: var(--_button-radius, var(--radius-element));
    font-family: inherit;
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    font-weight: var(--font-weight-medium);
    white-space: nowrap;
    min-width: 0;
    max-width: 100%;
    cursor: pointer;
    transition-property: background-image, background-color, color, opacity, transform;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    /* interactionOverlayStyles.backgroundImage：按压强度 + 按压画（共享模块） */
    --astryx-press-alpha: 0;
    --_press-paint: color-mix(in srgb, var(--color-overlay-pressed) calc(var(--astryx-press-alpha) * 100%), transparent);
    --_press-paint-image: linear-gradient(var(--_press-paint), var(--_press-paint));
  }
  .astryx-button:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  /* 自己的 popup 打开时按压不缩放（弹层锚定在静止位置）。 */
  .astryx-button[aria-expanded='true'][aria-haspopup]:not([aria-haspopup='false']) {
    transition-property: background-image, background-color, color, opacity;
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-button {
      transition-duration: 0;
    }
  }
  .astryx-button:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--button-focus-offset);
  }

  /* ==========================================================================
   * styles.pressable / trackedOverlay / pressableTracked
   * ======================================================================== */
  .astryx-button--pressable {
    --_astryx-press-scale: initial;
    transform: scale(1);
  }
  /* 鼠标按压交给 :active（coarse pointer 下由控制器写 data-astryx-press）。 */
  .astryx-button--pressable:active:where(:not(:disabled, [aria-disabled='true'], [aria-expanded='true'][aria-haspopup]:not([aria-haspopup='false']))) {
    transform: scale(var(--_astryx-press-scale, 0.98));
  }
  @media (pointer: coarse) {
    .astryx-button--pressable:active:where(:not(:disabled, [aria-disabled='true'], [aria-expanded='true'][aria-haspopup]:not([aria-haspopup='false']))) {
      transform: scale(1);
    }
  }
  @media (prefers-reduced-motion: reduce) and (pointer: coarse) {
    .astryx-button--pressable:active:where(:not(:disabled, [aria-disabled='true'], [aria-expanded='true'][aria-haspopup]:not([aria-haspopup='false']))) {
      transform: scale(1);
    }
  }
  @media (prefers-reduced-motion: reduce) and (not (pointer: coarse)) {
    .astryx-button--pressable:active:where(:not(:disabled, [aria-disabled='true'], [aria-expanded='true'][aria-haspopup]:not([aria-haspopup='false']))) {
      transform: scale(1);
    }
  }
  .astryx-button--pressable[data-astryx-press='on']:not([aria-expanded='true'][aria-haspopup]:not([aria-haspopup='false'])) {
    transform: scale(var(--_astryx-press-scale, 0.98));
  }
  @media (prefers-reduced-motion: reduce) and (pointer: coarse) {
    .astryx-button--pressable[data-astryx-press='on']:not([aria-expanded='true'][aria-haspopup]:not([aria-haspopup='false'])) {
      transform: scale(1);
    }
  }
  @media (prefers-reduced-motion: reduce) and (not (pointer: coarse)) {
    .astryx-button--pressable[data-astryx-press='on']:not([aria-expanded='true'][aria-haspopup]:not([aria-haspopup='false'])) {
      transform: scale(1);
    }
  }
  .astryx-button--group-track-overlay:active:not([data-astryx-press='on']) {
    background-size: 0 0;
  }
  /* tracker 可以独立控制脱离 ButtonGroup 样式的按钮。 */
  .astryx-button--group-tracked {
    transform: scale(1);
  }
  .astryx-button--group-tracked:active:not([data-astryx-press='on']) {
    background-size: 0 0;
  }
  .astryx-button--group-tracked[data-astryx-press='on']:not([aria-expanded='true'][aria-haspopup]:not([aria-haspopup='false'])) {
    transform: scale(var(--_astryx-press-scale, 0.98));
  }
  @media (prefers-reduced-motion: reduce) and (pointer: coarse) {
    .astryx-button--group-tracked[data-astryx-press='on'] {
      transform: scale(1);
    }
  }
  @media (prefers-reduced-motion: reduce) and (not (pointer: coarse)) {
    .astryx-button--group-tracked[data-astryx-press='on'] {
      transform: scale(1);
    }
  }

  /* ==========================================================================
   * styles.inactive / disabled / ariaDisabled
   * ======================================================================== */
  .astryx-button[aria-disabled='true'] {
    background-image: none;
    cursor: default;
    transform: none;
  }
  .astryx-button[aria-disabled='true']:active {
    background-image: none;
    transform: none;
  }
  .astryx-button[aria-disabled='true'][data-astryx-press='on'] {
    background-image: none;
    transform: none;
  }
  /* 只有真正 disabled（isDisabled / 组禁用）降透明度；busy-only 不降。 */
  .astryx-button--true-disabled {
    opacity: 0.5;
  }

  /* ==========================================================================
   * styles.iconOnly / endContentWrapper / iconWrapper / contentWrapper / labelText
   * ======================================================================== */
  .astryx-button--icon-only {
    --button-icon-only-aspect: 1 / 1;
    aspect-ratio: var(--button-icon-only-aspect);
    padding-inline: 0;
    padding-block: 0;
    flex-shrink: 0;
    max-width: none;
  }
  .astryx-button__end-content {
    display: inline-flex;
    align-items: center;
    color: inherit;
  }
  .astryx-button__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  /* 官方 Icon/IconSize.stylex.ts iconBoxSizeStyles（Button 用 sm / md 两档） */
  .astryx-button__icon--sm {
    width: 1rem;
    height: 1rem;
    font-size: 1rem;
  }
  .astryx-button__icon--md {
    width: 1.25rem;
    height: 1.25rem;
    font-size: 1.25rem;
  }
  .astryx-button__content {
    display: flex;
    flex-grow: 1;
    flex-shrink: 1;
    flex-basis: auto;
    align-self: stretch;
    flex-direction: inherit;
    flex-wrap: inherit;
    align-items: inherit;
    justify-content: inherit;
    gap: inherit;
    min-width: 0;
  }
  .astryx-button__label {
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }
  /* styles.link */
  .astryx-button--link {
    text-decoration: none;
  }

  /* ==========================================================================
   * dynamicStyles.width —— 官方镜像：width prop 直接写内联 style（与官方一致）。
   * 这条类规则只作为 L3 声明级锚点（动态值 ADR-4 的 var() 形态），运行时被内联
   * style 覆盖；见 README「已登记偏差」。
   * ======================================================================== */
  .astryx-button--sized {
    width: var(--astryx-button-width);
  }

  /* ==========================================================================
   * sizeStyles / iconOnlySizeStyles
   * ======================================================================== */
  .astryx-button:not(.astryx-button--icon-only)[data-size='sm'] {
    height: max(var(--size-element-sm), 1lh);
  }
  .astryx-button:not(.astryx-button--icon-only)[data-size='md'] {
    height: max(var(--size-element-md), 1lh);
  }
  .astryx-button:not(.astryx-button--icon-only)[data-size='lg'] {
    height: max(var(--size-element-lg), 1lh);
  }
  .astryx-button--icon-only[data-size='sm'] {
    height: var(--size-element-sm);
  }
  .astryx-button--icon-only[data-size='md'] {
    height: var(--size-element-md);
  }
  .astryx-button--icon-only[data-size='lg'] {
    height: var(--size-element-lg);
  }

  /* ==========================================================================
   * elevationStyles（组内由 ButtonGroup 拥有 elevation）
   * ======================================================================== */
  .astryx-button:not(.astryx-button--grouped)[data-elevation='none'] {
    box-shadow: none;
  }
  .astryx-button:not(.astryx-button--grouped)[data-elevation='low'] {
    box-shadow: var(--shadow-low);
  }
  .astryx-button:not(.astryx-button--grouped)[data-elevation='med'] {
    box-shadow: var(--shadow-med);
  }
  .astryx-button:not(.astryx-button--grouped)[data-elevation='high'] {
    box-shadow: var(--shadow-high);
  }

  /* ==========================================================================
   * variants
   * ======================================================================== */
  .astryx-button[data-variant='primary'] {
    background-color: var(--color-accent);
    color: var(--color-on-accent);
    --_button-fill: var(--color-accent);
    --_button-on-fill: var(--color-on-accent);
  }
  .astryx-button[data-variant='secondary'] {
    background-color: var(--color-neutral);
    color: var(--color-text-primary);
  }
  .astryx-button[data-variant='ghost'] {
    background-color: transparent;
    color: var(--color-text-primary);
  }
  .astryx-button[data-variant='destructive'] {
    background-color: var(--color-error);
    color: var(--color-on-error);
    --_button-fill: var(--color-error);
    --_button-on-fill: var(--color-on-error);
  }
  @media (forced-colors: active) {
    .astryx-button[data-variant='destructive'] {
      border-color: CanvasText;
    }
  }
  .astryx-button[data-variant='destructive']:focus-visible {
    outline-color: var(--color-error);
  }

  /* ==========================================================================
   * interactionOverlayStyles.backgroundImage（hover / 鼠标 :active / 触摸按压）
   * 条件顺序 = 官方组合顺序：默认 hover → :active → coarse 覆盖 → 控制器属性。
   * ======================================================================== */
  .astryx-button:where(:not(:disabled, [aria-disabled='true']))[data-astryx-press='on'],
  .astryx-button:where(:not(:disabled, [aria-disabled='true']))[data-astryx-press='fading'] {
    --astryx-press-alpha: 1;
    background-image: var(--_press-paint-image);
  }
  .astryx-button:where(:not(:disabled, [aria-disabled='true'])):active {
    background-image: linear-gradient(var(--color-overlay-pressed), var(--color-overlay-pressed));
  }
  @media (pointer: coarse) {
    .astryx-button:where(:not(:disabled, [aria-disabled='true'])):active {
      background-image: none;
    }
  }
  @media (hover: hover) {
    .astryx-button:where(:not(:disabled, [aria-disabled='true'])):hover {
      background-image: linear-gradient(var(--color-overlay-hover), var(--color-overlay-hover));
    }
    .astryx-button:where(:not(:disabled, [aria-disabled='true'])):active {
      background-image: linear-gradient(var(--color-overlay-pressed), var(--color-overlay-pressed));
    }
  }
  @media (hover: hover) and (pointer: coarse) {
    .astryx-button:where(:not(:disabled, [aria-disabled='true'])):active {
      background-image: none;
    }
  }
  /* 释放动画：主题 exit 时长；coarse pointer 下交给 ::before 层（行按压层）。 */
  .astryx-button[data-astryx-press='fading'] {
    animation-name: astryx-button-press-release;
    animation-duration: var(--duration-exit);
    animation-timing-function: var(--ease-exit);
    animation-fill-mode: both;
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-button[data-astryx-press='fading'] {
      animation-duration: min(var(--duration-exit), 200ms);
    }
  }
  @media (pointer: coarse) {
    .astryx-button[data-astryx-press='fading'] {
      animation-name: none;
    }
  }
  @keyframes astryx-button-press-release {
    from {
      --astryx-press-alpha: 1;
    }
    to {
      --astryx-press-alpha: 0;
    }
  }

  /* ==========================================================================
   * rowPressLayerStyles.cell —— 触摸按压的 ::before 合成层
   * 仅 coarse pointer + 按压中生效；栈上下文只在这段时间建立。
   * ======================================================================== */
  @media (pointer: coarse) {
    .astryx-button:where(:not(:disabled, [aria-disabled='true'])):is([data-astryx-press='on'], [data-astryx-press='fading']) {
      isolation: isolate;
    }
    .astryx-button:where(:not(:disabled, [aria-disabled='true'])):is([data-astryx-press='on'], [data-astryx-press='fading'])::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -1;
      border-radius: inherit;
      pointer-events: none;
      background-color: var(--color-overlay-pressed);
    }
    .astryx-button:where(:not(:disabled, [aria-disabled='true']))[data-astryx-press='on']::before {
      opacity: 1;
    }
    .astryx-button:where(:not(:disabled, [aria-disabled='true']))[data-astryx-press='fading']::before {
      opacity: 0;
      animation-name: astryx-button-cell-release;
      animation-duration: var(--duration-exit);
      animation-timing-function: var(--ease-exit);
      animation-fill-mode: both;
    }
  }
  @media (pointer: coarse) and (prefers-reduced-motion: reduce) {
    .astryx-button:where(:not(:disabled, [aria-disabled='true']))[data-astryx-press='fading']::before {
      animation-duration: min(var(--duration-exit), 200ms);
    }
  }
  @keyframes astryx-button-cell-release {
    from {
      opacity: 1;
    }
    to {
      opacity: 0;
    }
  }
  /* controlPressLayerStyles.control */
  @media (pointer: coarse) {
    .astryx-button:is([data-astryx-press='on'], [data-astryx-press='fading']) {
      will-change: transform;
    }
  }
  /* 组跟踪器绘制的按压反馈在粗指针下使用独立合成层。 */
  .astryx-button--group-tracked:where(:not(:disabled, [aria-disabled='true']))[data-astryx-press='on'],
  .astryx-button--group-tracked:where(:not(:disabled, [aria-disabled='true']))[data-astryx-press='fading'] {
    background-image: var(--_press-paint-image);
  }
  @media (pointer: coarse) {
    .astryx-button--group-tracked:where(:not(:disabled, [aria-disabled='true']))[data-astryx-press='on'],
    .astryx-button--group-tracked:where(:not(:disabled, [aria-disabled='true']))[data-astryx-press='fading'] {
      background-image: none;
    }
  }

  /* ==========================================================================
   * loadingStyles（内容隐藏 + spinner 覆盖层）
   * ======================================================================== */
  .astryx-button__content--loading {
    color: transparent;
  }
  .astryx-button__content--loading-delayed {
    animation-name: astryx-button-content-hide;
    animation-duration: 1ms;
    animation-fill-mode: forwards;
    animation-delay: var(--duration-medium-min);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-button__content--loading-delayed {
      animation-delay: 0;
    }
  }
  .astryx-button__spinner {
    position: absolute;
    top: 0;
    inset-inline-start: 0;
    inset-inline-end: 0;
    bottom: 0;
    display: grid;
    place-items: center;
  }
  .astryx-button__spinner--delayed {
    animation-name: astryx-button-spinner-reveal;
    animation-duration: var(--duration-fast);
    animation-fill-mode: backwards;
    animation-delay: var(--duration-medium-min);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-button__spinner--delayed {
      animation-delay: 0;
    }
  }
  @keyframes astryx-button-spinner-reveal {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  @keyframes astryx-button-content-hide {
    from {
      color: inherit;
    }
    to {
      color: transparent;
    }
  }

  /* ==========================================================================
   * groupStyles（Button 在 ButtonGroup 内的圆角/分隔线）
   * ======================================================================== */
  .astryx-button--group-horizontal {
    border-start-start-radius: 0;
    border-end-start-radius: 0;
    border-start-end-radius: 0;
    border-end-end-radius: 0;
    border-inline-start-width: var(--border-width);
    border-inline-start-style: solid;
    border-inline-start-color: var(--color-border);
  }
  .astryx-button--group-horizontal:first-child {
    border-start-start-radius: var(--radius-element);
    border-end-start-radius: var(--radius-element);
    border-inline-start-width: 0;
    border-inline-start-style: none;
  }
  .astryx-button--group-horizontal:nth-last-child(1 of :not([popover]):not(template):not(dialog):not([data-astryx-tooltip-description])) {
    border-start-end-radius: var(--radius-element);
    border-end-end-radius: var(--radius-element);
  }
  .astryx-button--group-vertical {
    border-start-start-radius: 0;
    border-start-end-radius: 0;
    border-end-start-radius: 0;
    border-end-end-radius: 0;
    border-top-width: var(--border-width);
    border-top-style: solid;
    border-top-color: var(--color-border);
  }
  .astryx-button--group-vertical:first-child {
    border-start-start-radius: var(--radius-element);
    border-start-end-radius: var(--radius-element);
    border-top-width: 0;
    border-top-style: none;
  }
  .astryx-button--group-vertical:nth-last-child(1 of :not([popover]):not(template):not(dialog):not([data-astryx-tooltip-description])) {
    border-end-start-radius: var(--radius-element);
    border-end-end-radius: var(--radius-element);
  }
  /* 实心变体（primary / destructive）在组内的分隔线用 on-accent 色。 */
  .astryx-button--group-horizontal[data-variant='primary'],
  .astryx-button--group-horizontal[data-variant='destructive'] {
    border-inline-start-color: var(--color-on-accent);
  }
  .astryx-button--group-vertical[data-variant='primary'],
  .astryx-button--group-vertical[data-variant='destructive'] {
    border-top-color: var(--color-on-accent);
  }

  /* ==========================================================================
   * forcedColorsEdge / forcedColorsEdgeColor（WP 高对比度）
   * ======================================================================== */
  @media (forced-colors: active) {
    /* 独立实心按钮：无填充后仍需可感知边界（WCAG 1.4.11）。 */
    .astryx-button:not(.astryx-button--grouped)[data-variant='primary'],
    .astryx-button:not(.astryx-button--grouped)[data-variant='secondary'],
    .astryx-button:not(.astryx-button--grouped)[data-variant='destructive'] {
      border-width: 1px;
      border-style: solid;
      border-color: ButtonText;
    }
    /* 组内水平：上下沿 + 末成员尾沿。 */
    .astryx-button--group-horizontal[data-variant='primary'],
    .astryx-button--group-horizontal[data-variant='secondary'],
    .astryx-button--group-horizontal[data-variant='destructive'] {
      border-top-width: 1px;
      border-top-style: solid;
      border-bottom-width: 1px;
      border-bottom-style: solid;
    }
    .astryx-button--group-horizontal[data-variant='primary']:first-child,
    .astryx-button--group-horizontal[data-variant='secondary']:first-child,
    .astryx-button--group-horizontal[data-variant='destructive']:first-child {
      border-inline-start-width: 1px;
      border-inline-start-style: solid;
    }
    .astryx-button--group-horizontal[data-variant='primary']:nth-last-child(1 of :not([popover]):not(template):not(dialog):not([data-astryx-tooltip-description]):not([hidden])),
    .astryx-button--group-horizontal[data-variant='secondary']:nth-last-child(1 of :not([popover]):not(template):not(dialog):not([data-astryx-tooltip-description]):not([hidden])),
    .astryx-button--group-horizontal[data-variant='destructive']:nth-last-child(1 of :not([popover]):not(template):not(dialog):not([data-astryx-tooltip-description]):not([hidden])) {
      border-inline-end-width: 1px;
      border-inline-end-style: solid;
    }
    /* 组内垂直：左右沿 + 末成员底沿。 */
    .astryx-button--group-vertical[data-variant='primary'],
    .astryx-button--group-vertical[data-variant='secondary'],
    .astryx-button--group-vertical[data-variant='destructive'] {
      border-inline-start-width: 1px;
      border-inline-start-style: solid;
      border-inline-end-width: 1px;
      border-inline-end-style: solid;
    }
    .astryx-button--group-vertical[data-variant='primary']:first-child,
    .astryx-button--group-vertical[data-variant='secondary']:first-child,
    .astryx-button--group-vertical[data-variant='destructive']:first-child {
      border-top-width: 1px;
      border-top-style: solid;
    }
    .astryx-button--group-vertical[data-variant='primary']:nth-last-child(1 of :not([popover]):not(template):not(dialog):not([data-astryx-tooltip-description]):not([hidden])),
    .astryx-button--group-vertical[data-variant='secondary']:nth-last-child(1 of :not([popover]):not(template):not(dialog):not([data-astryx-tooltip-description]):not([hidden])),
    .astryx-button--group-vertical[data-variant='destructive']:nth-last-child(1 of :not([popover]):not(template):not(dialog):not([data-astryx-tooltip-description]):not([hidden])) {
      border-bottom-width: 1px;
      border-bottom-style: solid;
    }
    /* 组内边色：destructive → CanvasText，其余 ButtonText。 */
    .astryx-button--group-horizontal[data-variant='destructive'] {
      border-top-color: CanvasText;
      border-bottom-color: CanvasText;
    }
    .astryx-button--group-horizontal[data-variant='destructive']:nth-last-child(1 of :not([popover]):not(template):not(dialog):not([data-astryx-tooltip-description]):not([hidden])) {
      border-inline-end-color: CanvasText;
    }
    .astryx-button--group-horizontal[data-variant='primary'],
    .astryx-button--group-horizontal[data-variant='secondary'] {
      border-top-color: ButtonText;
      border-bottom-color: ButtonText;
    }
    .astryx-button--group-horizontal[data-variant='primary']:nth-last-child(1 of :not([popover]):not(template):not(dialog):not([data-astryx-tooltip-description]):not([hidden])),
    .astryx-button--group-horizontal[data-variant='secondary']:nth-last-child(1 of :not([popover]):not(template):not(dialog):not([data-astryx-tooltip-description]):not([hidden])) {
      border-inline-end-color: ButtonText;
    }
    .astryx-button--group-vertical[data-variant='destructive'] {
      border-inline-start-color: CanvasText;
      border-inline-end-color: CanvasText;
    }
    .astryx-button--group-vertical[data-variant='destructive']:nth-last-child(1 of :not([popover]):not(template):not(dialog):not([data-astryx-tooltip-description]):not([hidden])) {
      border-bottom-color: CanvasText;
    }
    .astryx-button--group-vertical[data-variant='primary'],
    .astryx-button--group-vertical[data-variant='secondary'] {
      border-inline-start-color: ButtonText;
      border-inline-end-color: ButtonText;
    }
    .astryx-button--group-vertical[data-variant='primary']:nth-last-child(1 of :not([popover]):not(template):not(dialog):not([data-astryx-tooltip-description]):not([hidden])),
    .astryx-button--group-vertical[data-variant='secondary']:nth-last-child(1 of :not([popover]):not(template):not(dialog):not([data-astryx-tooltip-description]):not([hidden])) {
      border-bottom-color: ButtonText;
    }
  }

  /* ==========================================================================
   * touchHitAreaStyles.layer（Button 把触摸命中带画在内容包装层的 ::after 上）
   * insets 由 useTouchHitArea 测量写入根元素后继承到这里（W11-hitArea 已接线）。
   * ======================================================================== */
  @media (pointer: coarse) {
    .astryx-button__content--hit-area::after {
      content: '';
      position: absolute;
      inset: calc((var(--astryx-hit-inset-top, 0px) + var(--_hit-border-top, 0px)) * -1) calc((var(--astryx-hit-inset-right, 0px) + var(--_hit-border-right, 0px)) * -1) calc((var(--astryx-hit-inset-bottom, 0px) + var(--_hit-border-bottom, 0px)) * -1) calc((var(--astryx-hit-inset-left, 0px) + var(--_hit-border-left, 0px)) * -1);
      clip-path: polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, var(--astryx-hit-inset-left, 0px) var(--astryx-hit-inset-top, 0px), calc(100% - var(--astryx-hit-inset-right, 0px)) var(--astryx-hit-inset-top, 0px), calc(100% - var(--astryx-hit-inset-right, 0px)) calc(100% - var(--astryx-hit-inset-bottom, 0px)), var(--astryx-hit-inset-left, 0px) calc(100% - var(--astryx-hit-inset-bottom, 0px)), var(--astryx-hit-inset-left, 0px) var(--astryx-hit-inset-top, 0px));
    }
  }

  @property --astryx-press-alpha {
    syntax: '<number>';
    inherits: true;
    initial-value: 0;
  }
}
</style>

