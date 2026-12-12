<template>
  <div v-bind="rootAttrs" :class="rootClass">
    <div
      ref="rowEl"
      class="astryx-checkbox-input__row"
      :class="rowClass"
      v-bind="rowAttrs">
      <div
        class="astryx-checkbox-input__box"
        :class="boxClass"
        v-bind="boxAttrs"
        @focusin="focusProps.onFocus"
        @focusout="focusProps.onBlur">
        <input
          ref="inputEl"
          v-bind="inputAttrs"
          :class="inputClass"
          :style="inputStyle"
          @change="handleChange"
          @focus="handleFocus"
          @blur="handleBlur" />
        <span ref="indicatorEl" class="astryx-checkbox-input__indicator-slot">
          <!--
            官方 `useIndicator('checkbox')` 从主题注册表取控制件；Vue 版同款
            （默认解析到 Indicator/CheckboxIndicator.vue）。loading 时把 Spinner
            作为 children 传入，替换 indicator 的状态标记（官方同款）。
          -->
          <component
            :is="CheckboxControl"
            :state="indicatorState"
            :size="size"
            :is-disabled="isDisabled">
            <Spinner v-if="isBusy" size="sm" shade="inherit" />
          </component>
        </span>
      </div>
      <div class="astryx-checkbox-input__label-wrapper">
        <FieldLabel class="astryx-checkbox-label" v-bind="labelBindings" />
      </div>
    </div>
    <FieldStatus
      v-if="status?.message"
      :id="statusMessageId"
      :type="status.type"
      :message="status.message"
      variant="detached"
      class="astryx-checkbox-input__status" />
    <!--
      禁用原因：官方 SSR/水合首帧用 VisuallyHidden 承载 id（层未渲染），水合完成后
      改由 Tooltip 的内容 span 承载（`DisabledMessageTooltip`）。Tooltip 已移植，
      交互挂在整行（hover/focus 均可打开），定位在复选框上。
    -->
    <template v-if="showsDisabledMessage">
      <VisuallyHidden v-if="isHydrating" :id="disabledMessageId">{{
        disabledMessage
      }}</VisuallyHidden>
      <DisabledMessageTooltip
        v-else
        :message="disabledMessage ?? ''"
        :message-id="disabledMessageId"
        :row-el="rowEl"
        :input-el="inputEl" />
    </template>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CheckboxInput/CheckboxInput.tsx（722 行）

/**
 * @file CheckboxInput.vue
 * @input props（见 CheckboxInput.types.ts）+ 原生 DOM 监听（经 attrs 落到内部 input）
 * @output 与官方 SSR 同构的复选框：根 `.astryx-checkbox-input[data-size]`，
 *   行容器（按压表面）→ 复选框盒（`data-astryx-press-box`）→ 隐藏原生
 *   `<input type="checkbox">` + 装饰性 indicator；标签列（`astryx-field-label`
 *   + `astryx-checkbox-label`）与描述；`status.message` 时追加 FieldStatus。
 * @position 勾选类控件核心；被 CheckboxListItem 复用。
 *
 * 行为逐条对齐官方：
 * - **禁用 = `aria-disabled` + `form=""`**，从不写原生 `disabled`（input 保持可聚焦，
 *   激活被 onChange 守卫拦下）；禁用时 `name` 不输出（不参与提交）。
 * - **只读 = `readOnly` + `aria-readonly`**，状态满不透明度、阻止交互。
 * - **不确定态**：不写 `aria-checked`（官方同款：原生 indeterminate DOM 属性才是
 *   权威），客户端把 `el.indeterminate` 赋为 `isIndeterminate`；原生点击会清掉它，
 *   受控未更新时在 nextTick 恢复。
 * - 必填：`required` + `aria-required`；错误状态 → `aria-invalid="true"`，
 *   必填且无错误 → `aria-invalid="false"`（官方写法）。
 * - loading/`changeAction` pending → `aria-busy` + indicator 内 Spinner。
 * - 视觉隐藏标签由 `isLabelHidden` 控制；描述/状态/禁用原因用 `useId()` 生成 id
 *   并入 `aria-describedby`（顺序：调用方 → 描述 → 状态 → 禁用原因）。
 *
 * 依赖组件：`FieldLabel`（`../Field`，与官方一致复用）承担标签/描述/必填可选标记；
 * `FieldStatus`（`../FieldStatus`）承担状态消息；`Spinner`（`../Spinner`）承担 loading。
 *
 * 已接入 `components/Indicator`（官方 `useIndicator('checkbox')`）：默认 visual
 * 与 `data-*` / hover 染色 / 主题 `indicators` 定制面归 Indicator 目录，本文件不再
 * 内联指示器 DOM 与样式。焦点环仍由宿主画在 indicator 元素上。
 *
 * 按压与命中（见 docs/parity/CheckboxInput.md）：
 * - 共享控制器按最近 pressable 表面绘制鼠标、触控笔和触摸按压。
 * - 启用的原生控件盒交给 boxHold 锁定文本选择，并在长按无浏览器点击时补发点击。
 * - `disabledMessage` 的 Tooltip 已接线（复用 `components/Tooltip`）：SSR 由
 *   VisuallyHidden 承载 id，水合后由 Tooltip 内容 span 承载（官方同款）。
 */

import {
  computed,
  defineComponent,
  h,
  inject,
  nextTick,
  normalizeStyle,
  onBeforeUnmount,
  onMounted,
  getCurrentInstance,
  ref,
  toValue,
  useAttrs,
  useId,
  ssrContextKey,
  useTemplateRef,
  watch,
  type CSSProperties,
  type PropType,
} from 'vue';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {registerBoxHold} from '../../utils/boxHold';
import {pressBoxProps} from '../../utils/pressBox';
import {
  useBusyAnnouncement,
  useIndicatorFocusRing,
  usePressFeedback,
} from '../../composables';
import {useHitAreaWatch} from '../../composables/useTouchHitArea';
import {INDICATOR_SCOPE_ATTRIBUTE} from '../Indicator';
import {useIndicatorComponent} from '../Indicator/indicatorRegistry';
import {Spinner} from '../Spinner';
import {FieldStatus} from '../FieldStatus';
import {FieldLabel} from '../Field';
import {VisuallyHidden} from '../VisuallyHidden';
import {useTooltipInternal} from '../Tooltip/useTooltip';
import {textChangeEvent} from '../TextInput';
import {CheckboxRowPressContext} from './CheckboxRowPressContext';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/CheckboxInput/CheckboxInput.generated';
import type {
  CheckboxInputChangeEvent,
  CheckboxInputFocusEvent,
  CheckboxInputProps,
  CheckboxInputValue,
} from './CheckboxInput.types';

registerBoxHold();

defineOptions({name: 'AstryxCheckboxInput', inheritAttrs: false});

const props = withDefaults(defineProps<CheckboxInputProps>(), {
  isLabelHidden: false,
  isLoading: false,
  isDisabled: false,
  isReadOnly: false,
  isOptional: false,
  isRequired: false,
  size: 'md',
  value: undefined,
  defaultValue: undefined,
});

const emit = defineEmits<{
  /** 官方 `onChange(checked, e)` 的事件形态（同时调用 prop 形态）。 */
  change: [checked: boolean, event: CheckboxInputChangeEvent];
  /** `v-model:value` 支持（受控/非受控同发）。 */
  'update:value': [value: CheckboxInputValue];
}>();

registerEnglishFallback(english);
const t = useComponentTranslator();
const attrs = useAttrs();
const pressable = usePressFeedback();
/** 官方 `const CheckboxControl = useIndicator('checkbox')`（主题可按名字替换）。 */
const CheckboxControl = useIndicatorComponent('checkbox');

// ---------------------------------------------------------------------------
// 受控 / 非受控（受控：value !== undefined；官方为纯受控组件）
// ---------------------------------------------------------------------------
const internalValue = ref<CheckboxInputValue>(props.defaultValue ?? false);
const isControlled = computed(
  () => (props.value as CheckboxInputValue | undefined) !== undefined,
);
const currentValue = computed<CheckboxInputValue>(() =>
  isControlled.value
    ? (props.value as CheckboxInputValue)
    : internalValue.value,
);
function setValue(next: CheckboxInputValue): void {
  if (!isControlled.value) internalValue.value = next;
  emit('update:value', next);
}

// ---------------------------------------------------------------------------
// 异步 changeAction 的乐观值（官方 useOptimistic + useTransition）
// ---------------------------------------------------------------------------
const optimistic = ref<CheckboxInputValue | null>(null);
let pendingActions = 0;
const effectiveValue = computed<CheckboxInputValue>(
  () => optimistic.value ?? currentValue.value,
);
const isBusy = computed(() => props.isLoading || effectiveValue.value !== currentValue.value);
const isIndeterminate = computed(() => effectiveValue.value === 'indeterminate');
const isChecked = computed(() => effectiveValue.value === true);


// ---------------------------------------------------------------------------
// id 连线（官方三个 useId + 可选 id prop）
// ---------------------------------------------------------------------------
const generatedId = useId();
const resolvedId = computed(() => props.id || generatedId);
const descriptionId = useId();
const statusMessageId = useId();
const disabledMessageId = useId();
const showsDisabledMessage = computed(
  () => props.isDisabled && !!props.disabledMessage,
);

/** FieldLabel（官方 FieldLabel 复用）的 props；labelID 不传（CheckboxInput 无）。 */
const labelBindings = computed(() => ({
  label: props.label,
  labelIcon: props.labelIcon,
  inputID: resolvedId.value,
  isLabelHidden: props.isLabelHidden,
  isDisabled: props.isDisabled,
  isOptional: props.isOptional,
  isRequired: props.isRequired,
  description: props.description,
  descriptionID: descriptionId,
}));

/** 官方 `joinAriaIDs` 顺序：调用方 → 描述 → 状态消息 → 禁用原因。 */
const ariaDescribedBy = computed(() => {
  const ids: string[] = [];
  const caller = attrs['aria-describedby'];
  if (typeof caller === 'string' && caller !== '') ids.push(caller);
  if (props.description) ids.push(descriptionId);
  if (props.status?.message) ids.push(statusMessageId);
  if (showsDisabledMessage.value) ids.push(disabledMessageId);
  return ids.length > 0 ? ids.join(' ') : undefined;
});


// ---------------------------------------------------------------------------
// 原生 indeterminate DOM 属性（官方 ref 回调赋值；客户端才有 DOM）
// ---------------------------------------------------------------------------
const inputEl = useTemplateRef<HTMLInputElement>('inputEl');
function syncIndeterminate(): void {
  const el = inputEl.value;
  if (el) el.indeterminate = isIndeterminate.value;
}
watch([inputEl, isIndeterminate], syncIndeterminate, {flush: 'post'});
onMounted(syncIndeterminate);
/** 受控值未更新时，把原生 checked / indeterminate 收回到受控状态。 */
function restoreNativeState(): void {
  void nextTick(() => {
    const el = inputEl.value;
    if (!el) return;
    el.checked = isChecked.value;
    el.indeterminate = isIndeterminate.value;
  });
}

// ---------------------------------------------------------------------------
// attrs 路由：class/style/xstyle → 根；其余 → input（官方 `...rest` 落在 input）
// ---------------------------------------------------------------------------
const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style == null ? undefined : normalizeStyle([attrs.style]) as CSSProperties);
/** 官方 rest：除 class/style 外全部落到 input；`onChange` 用事件通道，不再透传。 */
const restAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class' || key === 'style') continue;
    if (key === 'aria-describedby') continue;
    if (key === 'onChange' || key === 'onUpdate:value') continue;
    if (key === 'onFocus' || key === 'onBlur') continue;
    out[key] = value;
  }
  return out;
});
/** 官方 `withholdCallerHandlers(rest, isDisabled)`：禁用时丢弃除 focus/blur 外的 on*。 */
const withheldAttrs = computed<Record<string, unknown>>(() => {
  const rest = restAttrs.value;
  if (!props.isDisabled) return rest;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rest)) {
    if (/^on[A-Z]/.test(key) && !/^on(Focus|Blur)/.test(key)) continue;
    out[key] = value;
  }
  return out;
});

const callerFocus = computed(
  () => attrs.onFocus as ((event: FocusEvent) => void) | undefined,
);
const callerBlur = computed(
  () => attrs.onBlur as ((event: FocusEvent) => void) | undefined,
);

const inputAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {...withheldAttrs.value};
  out['id'] = resolvedId.value;
  out['type'] = 'checkbox';
  if (props.isDisabled) delete out.name;
  else if (props.htmlName != null) out['name'] = props.htmlName;
  out['checked'] = isChecked.value;
  if (props.isDisabled) out['aria-disabled'] = 'true';
  if (props.isDisabled) out['form'] = '';
  if (props.isReadOnly) out['readOnly'] = true;
  if (props.isRequired) out['required'] = true;
  if (props.isRequired) out['aria-required'] = 'true';
  if (props.isReadOnly) out['aria-readonly'] = 'true';
  const describedBy = ariaDescribedBy.value;
  if (describedBy != null) out['aria-describedby'] = describedBy;
  if (props.status?.type === 'error') out['aria-invalid'] = 'true';
  else if (props.isRequired) out['aria-invalid'] = 'false';
  if (isBusy.value) out['aria-busy'] = 'true';
  if (!props.isDisabled && attrs.onClick != null) out['onClick'] = attrs.onClick;
  return out;
});

/** 官方 `<input>` 内联样式只有一个 transform 变量（StyleX 编译形态，ADR-4）。 */
const inputStyle = computed<CSSProperties>(
  () =>
    ({
      '--astryx-checkbox-input-transform': 'translate(-50%, -50%)',
    }) as CSSProperties,
);

// ---------------------------------------------------------------------------
// 主题类 + 内部修饰类
// ---------------------------------------------------------------------------
const themed = computed(() => themeProps('checkbox-input', {size: props.size}));
const themedData = computed(() => {
  const {class: _class, ...data} = themed.value;
  return data as Record<string, unknown>;
});

const widthStyle = computed<CSSProperties | undefined>(() => {
  if (props.width == null) return undefined;
  const value =
    typeof props.width === 'number' ? `${props.width}px` : String(props.width);
  return {'--astryx-checkbox-input-width': value} as CSSProperties;
});

const rootClass = computed(() =>
  cx(
    themed.value.class,
    props.width != null && 'astryx-checkbox-input--sized',
    props.className,
    callerClass.value,
  ),
);
const rootAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {...themedData.value};
  const style = toStyle(widthStyle.value, props.xstyle as XStyle, props.style, callerStyle.value);
  if (style != null) out['style'] = style;
  return out;
});

/** 官方 `ownsPress = !isDisabled && !isRowPressSurface`（行内按压表面）。 */
// A row around the checkbox that answers a press anywhere on it (a
// CheckboxListItem) owns the touch press instead — 官方 `use(CheckboxRowPressContext)`。
const rowPressSurfaceContext = inject(CheckboxRowPressContext, false);
const isRowPressSurface = computed(() => toValue(rowPressSurfaceContext) === true);
const ownsPress = computed(() => !props.isDisabled && !isRowPressSurface.value);
const hasHitArea = computed(
  () => !props.isLabelHidden && !props.isDisabled && !props.isReadOnly,
);
const indicatorState = computed<'unchecked' | 'checked' | 'indeterminate'>(
  () =>
    isIndeterminate.value
      ? 'indeterminate'
      : isChecked.value
        ? 'checked'
        : 'unchecked',
);

const rowAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  if (ownsPress.value) Object.assign(out, pressable);
  return out;
});

// ---------------------------------------------------------------------------
// 宿主 → indicator 的 hover 通道（官方 `indicatorScope` StyleX marker）
// ---------------------------------------------------------------------------
/**
 * 官方把 `indicatorScope`（StyleX marker）展开到行上，编码成 SSR 里一个会被
 * parity:dom 归一化丢弃的 marker **类**；Vue 版 marker 是私有 data 属性
 * （`data-astryx-indicator-scope`），写进 SSR 会让本组件的 16 条 enabled fixtures
 * 全部报「多一个属性」❌（已实测）。因此只在客户端挂载后补标记：SSR DOM 与官方
 * 一致，交互后 hover 染色仍由 indicator 的 CSS（`[data-astryx-indicator-scope]:hover`）
 * 驱动，交互态继续留在 CSS。禁用时撤下标记（官方同款：禁用控件无 hover 反馈）。
 */
const rowEl = useTemplateRef<HTMLElement>('rowEl');
const indicatorEl = useTemplateRef<HTMLElement>('indicatorEl');
const {focusProps} = useIndicatorFocusRing(indicatorEl);
useBusyAnnouncement(() => isBusy.value, () => t('@astryx.spinner.loading'), indicatorEl);
// 官方 `useTouchHitArea(hasHitArea)`：粗指针下整行的不可见命中带（insets 写到
// 行上，由行 `::after` 带读取；行在 coarse 下 position: relative）。
useHitAreaWatch(rowEl, hasHitArea);
// SSR must not depend on whether the test runner itself has a jsdom window:
// the SSR context key is the render-time signal; a vnode element means hydration.
// Inject it directly (with a default) rather than useSSRContext(), which warns in
// a purely client-rendered component.
const isServerRendering = inject(ssrContextKey, null) != null;
const isHydrating = ref(isServerRendering || getCurrentInstance()?.vnode.el != null);
onMounted(() => { isHydrating.value = false; });
function syncIndicatorScope(): void {
  const el = rowEl.value;
  if (el == null) return;
  if (props.isDisabled) el.removeAttribute(INDICATOR_SCOPE_ATTRIBUTE);
  else el.setAttribute(INDICATOR_SCOPE_ATTRIBUTE, '');
}
onMounted(syncIndicatorScope);
watch(() => props.isDisabled, syncIndicatorScope, {flush: 'post'});

const rowClass = computed(() =>
  cx(
    props.isLabelHidden && 'astryx-checkbox-input__row--label-hidden',
    hasHitArea.value && 'astryx-checkbox-input__row--hit-area',
    !props.isDisabled && 'astryx-indicator__scope',
    !props.isDisabled &&
      (isRowPressSurface.value
        ? 'astryx-checkbox-input__row--row-press'
        : 'astryx-checkbox-input__row--press-hand-down'),
    ownsPress.value && 'astryx-checkbox-input__row--press-alpha',
  ),
);
const boxClass = computed(() =>
  cx(
    !props.isDisabled && 'astryx-checkbox-input__box--press-overlay',
    !props.isDisabled &&
      (isRowPressSurface.value
        ? 'astryx-checkbox-input__box--row-press-overlay'
        : 'astryx-checkbox-input__box--press-fill'),
  ),
);
const boxAttrs = computed<Record<string, unknown>>(() =>
  props.isDisabled ? {} : pressBoxProps,
);
const inputClass = computed(() =>
  cx(
    'astryx-checkbox-input__input',
    props.size === 'sm'
      ? 'astryx-checkbox-input__input--sm'
      : 'astryx-checkbox-input__input--md',
    props.isDisabled && 'astryx-checkbox-input__input--disabled',
  ),
);

// ---------------------------------------------------------------------------
// change 行为（官方 onChange 守卫 + changeAction 乐观值）
// ---------------------------------------------------------------------------
async function handleChange(event: Event): Promise<void> {
  const target = event.target as HTMLInputElement;
  if (props.isDisabled || isBusy.value || props.isReadOnly) {
    // 官方：激活会清掉原生 mixed 态，受控未更新时恢复 indeterminate。
    target.indeterminate = isIndeterminate.value;
    restoreNativeState();
    return;
  }
  const checked = target.checked;
  const changeEvent = textChangeEvent(event) as CheckboxInputChangeEvent;
  emit('change', checked, changeEvent);
  setValue(checked);
  const action = props.changeAction;
  if (action && !changeEvent.defaultPrevented) {
    pendingActions++;
    optimistic.value = checked;
    try {
      await action(checked, changeEvent);
    } finally {
      pendingActions--;
      if (pendingActions === 0) optimistic.value = null;
      restoreNativeState();
    }
  } else {
    restoreNativeState();
  }
}

function handleFocus(event: FocusEvent): void {
  props.onFocus?.(event as CheckboxInputFocusEvent);
  callerFocus.value?.(event);
}
function handleBlur(event: FocusEvent): void {
  props.onBlur?.(event as CheckboxInputFocusEvent);
  callerBlur.value?.(event);
}

defineExpose({
  /** 官方 ref 转发到原生 `<input>`；Vue 版暴露为 `el`。 */
  el: inputEl,
  focus: () => inputEl.value?.focus(),
  blur: () => inputEl.value?.blur(),
});

/**
 * 官方 `DisabledMessageTooltip`：禁用原因作为 tooltip——行上任意位置
 * hover/focus 打开，层定位在复选框上。官方经 `useTooltip` 的
 * `interactionRef(row)` / `positionRef(input)` 挂接父级渲染的两个元素；
 * Vue 版同款（不走 `<Tooltip>` 组件 prop）。
 */
const DisabledMessageTooltip = defineComponent({
  name: 'CheckboxDisabledMessageTooltip',
  props: {
    /** 提示文案（禁用原因）。 */
    message: {type: String, required: true},
    /** input 的 aria-describedby 指向的 span id（水合完成前不渲染本组件）。 */
    messageId: {type: String as PropType<string | undefined>, default: undefined},
    /** 交互锚点：整行。 */
    rowEl: {type: Object as PropType<HTMLElement | null>, default: null},
    /** 定位锚点：原生 checkbox。 */
    inputEl: {type: Object as PropType<HTMLElement | null>, default: null},
  },
  setup(dp) {
    const tooltip = useTooltipInternal({
      id: () => dp.messageId,
      placement: 'above',
      // The container row is not naturally focusable; focusin bubbles up
      // from the native checkbox, so always attach focus listeners.
      focusTrigger: 'always',
    });
    // 官方 useIsomorphicLayoutEffect：把行与复选框挂到 tooltip；元素在
    // 挂载后才有值，故用 flush:'post' 的 watcher 跟随模板 ref。
    watch(
      () => [dp.rowEl, dp.inputEl] as const,
      ([row, input]) => {
        tooltip.interactionRef(row);
        tooltip.positionRef(input);
      },
      {immediate: true, flush: 'post'},
    );
    onBeforeUnmount(() => {
      tooltip.interactionRef(null);
      tooltip.positionRef(null);
    });
    return () => tooltip.renderTooltip(dp.message);
  },
});
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * CheckboxInput.tsx styles.* —— 逐条照抄官方 stylex.create
   * ======================================================================== */
  .astryx-checkbox-input--sized {
    /* 官方 dynamicWidthStyles.width：动态类 + 内联 CSS 变量（ADR-4 镜像），
       仅在传入 width 时由 stylex.props 组合（CheckboxInput.tsx:510）。 */
    width: var(--astryx-checkbox-input-width);
  }
  .astryx-checkbox-input__row {
    display: flex;
    align-items: center;
    gap: var(--_checkbox-input-gap, var(--spacing-2));
  }
  .astryx-checkbox-input__row--label-hidden {
    gap: 0;
  }
  @media (pointer: coarse) {
    .astryx-checkbox-input__row--hit-area {
      position: relative;
    }
    /* touchHitAreaStyles.layer（官方 internal/touchHitArea.stylex.ts） */
    .astryx-checkbox-input__row--hit-area::after {
      content: '';
      position: absolute;
      inset: calc((var(--astryx-hit-inset-top, 0px) + var(--_hit-border-top, 0px)) * -1) calc((var(--astryx-hit-inset-right, 0px) + var(--_hit-border-right, 0px)) * -1) calc((var(--astryx-hit-inset-bottom, 0px) + var(--_hit-border-bottom, 0px)) * -1) calc((var(--astryx-hit-inset-left, 0px) + var(--_hit-border-left, 0px)) * -1);
      clip-path: polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, var(--astryx-hit-inset-left, 0px) var(--astryx-hit-inset-top, 0px), calc(100% - var(--astryx-hit-inset-right, 0px)) var(--astryx-hit-inset-top, 0px), calc(100% - var(--astryx-hit-inset-right, 0px)) calc(100% - var(--astryx-hit-inset-bottom, 0px)), var(--astryx-hit-inset-left, 0px) calc(100% - var(--astryx-hit-inset-bottom, 0px)), var(--astryx-hit-inset-left, 0px) var(--astryx-hit-inset-top, 0px));
    }
  }
  /* styles.indicatorRowPressImage：行拥有按压时向 indicator 传下的私有变量。 */
  .astryx-checkbox-input__row--row-press {
    --_indicator-press-image: var(--_checkbox-row-press-paint, none);
    --_indicator-active-press: transparent;
  }
  /* ==========================================================================
   * G29：按压漆（官方 utils/interactionOverlay.stylex.ts 的 pressedAlpha +
   * privateAttributes/press.stylex.ts 的 handDown / activeFill / image）
   * `on` 为控制器（coarse 主指针由共享控制器、fine 主指针由本组件的行监听补写）
   * 写下的满强度；`fading` 是释放的退出动画，时长/曲线/Reduce Motion 与官方一致。
   * ======================================================================== */
  .astryx-checkbox-input__row--press-alpha {
    --astryx-press-alpha: 0;
    --_press-paint: color-mix(in srgb, var(--color-overlay-pressed) calc(var(--astryx-press-alpha) * 100%), transparent);
    --_press-paint-image: linear-gradient(var(--_press-paint), var(--_press-paint));
  }
  .astryx-checkbox-input__row--press-alpha[data-astryx-press='on'] {
    --astryx-press-alpha: 1;
  }
  .astryx-checkbox-input__row--press-alpha[data-astryx-press='fading'] {
    --astryx-press-alpha: 1;
    animation-name: astryx-checkbox-input-press-release;
    animation-duration: var(--duration-exit);
    animation-timing-function: var(--ease-exit);
    animation-fill-mode: both;
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-checkbox-input__row--press-alpha[data-astryx-press='fading'] {
      animation-duration: min(var(--duration-exit), 200ms);
    }
  }
  @keyframes astryx-checkbox-input-press-release {
    from {
      --astryx-press-alpha: 1;
    }
    to {
      --astryx-press-alpha: 0;
    }
  }
  /* indicatorPressPaintStyles.handDown：控制器绘制按压时把漆交给盒上的 ::after，
     并让 `:active` 的纯色填充让位（fine 指针下两者会同时成立）。 */
  .astryx-checkbox-input__row--press-hand-down[data-astryx-press='on'],
  .astryx-checkbox-input__row--press-hand-down[data-astryx-press='fading'] {
    --_indicator-press-image: var(--_press-paint-image);
    --_indicator-active-press: transparent;
  }
  /* indicatorPressPaintStyles.activeFill：控制器没有绘制的那次按压（无脚本 / 事件
     尚未接线）由 `:active` 画纯色；coarse 主指针下丢弃（控制器负责画）。 */
  .astryx-checkbox-input__row:active:not(
      [data-astryx-press='on'],
      [data-astryx-press='fading']
    ) {
    --_indicator-active-press: var(--color-overlay-pressed);
  }
  @media (pointer: coarse) {
    .astryx-checkbox-input__row:active:not(
        [data-astryx-press='on'],
        [data-astryx-press='fading']
      ) {
      --_indicator-active-press: transparent;
    }
  }
  .astryx-checkbox-input__box {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    isolation: isolate;
  }
  /* styles.indicatorPressOverlay::after —— 按压层画在 indicator 盒上。 */
  .astryx-checkbox-input__box--press-overlay::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: var(--radius-inner);
    pointer-events: none;
  }
  .astryx-checkbox-input__box--press-fill::after {
    background-color: var(--_indicator-active-press, transparent);
    background-image: var(--_indicator-press-image, none);
  }
  /* 官方条件：indicator 自己画按压（indicatorPressScope 标记）时不画 owner 层。 */
  .astryx-checkbox-input__box--press-overlay:has(
      .astryx-checkbox-input__indicator--owns-press, [data-astryx-indicator-press-scope]
    )::after {
    content: none;
  }
  /* styles.indicatorRowPressOverlay::after —— 行拥有按压时只画行声明的漆。 */
  .astryx-checkbox-input__box--row-press-overlay::after {
    background-color: transparent;
    background-image: var(--_checkbox-row-press-paint, none);
  }
  .astryx-checkbox-input__indicator-slot {
    display: contents;
  }
  .astryx-checkbox-input__input {
    position: absolute;
    top: 50%;
    left: 50%;
    margin: 0;
    padding: 0;
    opacity: 0;
    cursor: pointer;
    z-index: 1;
    /* 官方 rtlStyles.centerInline('-50%')：物理 left + translate，方向对称。 */
    transform: var(--astryx-checkbox-input-transform);
  }
  .astryx-checkbox-input__input:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  @media (pointer: coarse) {
    .astryx-checkbox-input__input {
      min-width: 24px;
      min-height: 24px;
    }
  }
  .astryx-checkbox-input__input--disabled {
    cursor: default;
  }
  .astryx-checkbox-input__input--sm {
    width: 20px;
    height: 20px;
  }
  .astryx-checkbox-input__input--md {
    width: 24px;
    height: 24px;
  }
  .astryx-checkbox-input__label-wrapper {
    display: flex;
    flex-direction: column;
  }
  .astryx-checkbox-input__description {
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-weight: var(--font-weight-normal);
    color: var(--color-text-secondary);
  }

}
</style>
