<template>
  <div v-bind="rootAttrs" :class="rootClass">
    <div ref="rowEl" class="astryx-switch-field__row" :class="rowClass" v-bind="rowAttrs">
      <template v-if="labelPosition === 'start'">
        <div class="astryx-switch-field__label-wrapper" :class="`astryx-switch-field__label-wrapper--${size}`">
          <FieldLabel class="astryx-switch-label" v-bind="labelBindings" />
        </div>
      </template>
      <div
        ref="surfaceEl"
        class="astryx-switch-field__wrapper"
        :class="{'astryx-switch-field__wrapper--interactive': !isDisabled && !isBusy}">
        <input
          ref="inputEl"
          v-bind="inputAttrs"
          class="astryx-switch-field__input"
          :class="inputClass"
          :style="inputStyle"
          @change="handleChange"
          @focus="handleFocus"
          @blur="handleBlur" />
        <div
          ref="trackEl"
          aria-hidden="true"
          v-bind="trackThemeData"
          class="astryx-switch"
          :class="trackClass">
          <div
            ref="thumbEl"
            v-bind="thumbThemeData"
            class="astryx-switch-thumb"
            :class="thumbClass">
            <Spinner v-if="isBusy" size="sm" />
          </div>
        </div>
      </div>
      <template v-if="labelPosition !== 'start'">
        <div class="astryx-switch-field__label-wrapper" :class="`astryx-switch-field__label-wrapper--${size}`">
          <FieldLabel class="astryx-switch-label" v-bind="labelBindings" />
        </div>
      </template>
    </div>
    <FieldStatus
      v-if="status?.message"
      :id="statusMessageId"
      :type="status.type"
      :message="status.message"
      variant="detached"
      class="astryx-switch-field__status" />
    <DisabledMessageTooltip v-if="showsDisabledMessage" />
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Switch/Switch.tsx（1194 行）

/**
 * @file Switch.vue
 * @input props（见 Switch.types.ts）+ 原生监听（attrs 落根元素）
 * @output 与官方 SSR 同构的开关：根 `.astryx-switch-field`（可选
 *   `data-label-position` / `data-label-spacing`）→ 行（pressable）→ 隐藏原生
 *   `<input type="checkbox" role="switch">` + `aria-hidden` 轨道
 *   `.astryx-switch[data-size][data-checked][data-disabled]` → 拇指
 *   `.astryx-switch-thumb`；标签列（`astryx-field-label` + `astryx-switch-label`）。
 * @position 勾选类控件；标签/描述/状态结构与 CheckboxInput 同族。
 *
 * 行为逐条对齐官方：
 * - **role="switch" + 原生 checked**：官方不写 `aria-checked`（原生 checkbox 的
 *   checked 状态经 role="switch" 暴露），本实现逐字符一致（不额外输出 aria-checked）。
 * - 禁用 = `aria-disabled` + `form=""`，不写原生 `disabled`；禁用时根部 onClick/
 *   onKeyDown/onKeyUp 被撤下（官方同款），input 的 name 不输出。
 * - loading / `changeAction` pending → `aria-busy` + thumb 内 Spinner；busy 时
 *   `pointer-events: none`；busy 开始用常驻 live region 播报 "Loading"。
 * - `labelPosition` / `labelSpacing` 反射为根 `data-*`（仅非默认值）；
 *   `labelSpacing="spread"` 时行 `justify-content: space-between; width:100%`。
 * - 宽度走动态类 + 内联 CSS 变量（ADR-4 镜像 StyleX 编译形态）。
 *
 * 缺口（G1 触摸/命中测量；详见 docs/parity/Switch.md）：
 * - `FieldLabel` 未移植：内联等价标签标记 + 作用域限定在 `.astryx-switch-field`
 *   下的字段标签样式；Field 落地后删除。
 * - 触摸按压/拖拽手势（`useSwitchTouch`、按压控制器）：只输出官方 SSR 的
 *   `data-astryx-pressable` / `data-astryx-press-holds-drag` 标记与轨道/拇指的
 *   按压层 CSS，不驱动 JS 手势与手感动画。
 * - 禁用原因由 input 引用，整行响应 hover 与 focus，浮层锚定到 input。
 * - `labelIcon` / `labelTooltip` 交给 FieldLabel 渲染。
 */

import {
  computed,
  nextTick,
  onMounted,
  ref,
  useAttrs,
  useId,
  useTemplateRef,
  watch,
  type CSSProperties,
} from 'vue';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {useAnnounce, usePressFeedback} from '../../composables';
import {useRawHitAreaWatch} from '../../composables/useTouchHitArea';
import {useSwitchTouch} from './useSwitchTouch';
import {switchTouchGeometry} from './switchTouch';
import {trackStateOf, type TrackState} from './switchFill';
import {Spinner} from '../Spinner';
import {FieldStatus} from '../FieldStatus';
import {VisuallyHidden} from '../VisuallyHidden';
import {useTooltip} from '../Tooltip';
import {FieldLabel} from '../Field';
import {textChangeEvent} from '../TextInput';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Switch/Switch.generated';
import type {
  SwitchChangeEvent,
  SwitchFocusEvent,
  SwitchProps,
} from './Switch.types';

defineOptions({name: 'AstryxSwitch', inheritAttrs: false});

const props = withDefaults(defineProps<SwitchProps>(), {
  isLabelHidden: false,
  isLoading: false,
  isDisabled: false,
  isOptional: false,
  isRequired: false,
  labelPosition: 'end',
  labelSpacing: 'hug',
  size: 'md',
  value: undefined,
  defaultValue: undefined,
});

const emit = defineEmits<{
  /** 官方 `onChange(checked, e)` 的事件形态。 */
  change: [checked: boolean, event: SwitchChangeEvent];
  /** `v-model:value` 支持。 */
  'update:value': [value: boolean];
}>();

registerEnglishFallback(english);
const t = useComponentTranslator();
const attrs = useAttrs();
const pressable = usePressFeedback();

// ---------------------------------------------------------------------------
// 受控 / 非受控 + 乐观值（官方 useOptimistic + useTransition）
// ---------------------------------------------------------------------------
const internalValue = ref<boolean>(props.defaultValue ?? false);
const isControlled = computed(
  () => (props.value as boolean | undefined) !== undefined,
);
const currentValue = computed<boolean>(() =>
  isControlled.value ? (props.value as boolean) : internalValue.value,
);
watch(
  () => props.defaultValue,
  next => {
    if (!isControlled.value && next !== undefined) internalValue.value = next;
  },
);
const optimistic = ref<boolean | null>(null);
let actionRevision = 0;
const isOn = computed(() => optimistic.value ?? currentValue.value);
const isBusy = computed(() => props.isLoading || isOn.value !== currentValue.value);

function setValue(next: boolean): void {
  if (!isControlled.value) internalValue.value = next;
  emit('update:value', next);
}

// ---------------------------------------------------------------------------
// loading 播报（官方 useAnnounce；英文 fallback "Loading"）
// ---------------------------------------------------------------------------
const announce = useAnnounce();
const announcedBusy = ref(false);
function announceBusyStart(): void {
  if (!isBusy.value) {
    announcedBusy.value = false;
    return;
  }
  if (announcedBusy.value) return;
  announcedBusy.value = true;
  announce(t('@astryx.switch.loading'));
}
onMounted(announceBusyStart);
watch(isBusy, announceBusyStart);

// ---------------------------------------------------------------------------
// id 连线（官方 useId；调用方 id 走 rest 落根元素，与官方一致）
// ---------------------------------------------------------------------------
const inputId = useId();
const descriptionId = useId();
const statusMessageId = useId();
const showsDisabledMessage = computed(
  () => props.isDisabled && !!props.disabledMessage,
);
const disabledMessageTooltip = useTooltip({
  placement: 'above',
  focusTrigger: 'always',
  get isEnabled() { return showsDisabledMessage.value; },
});
const DisabledMessageTooltip = () => disabledMessageTooltip.renderTooltip(props.disabledMessage);

/** 官方 joinAriaIDs 顺序：调用方 → 描述 → 状态消息 → 禁用原因。 */
const ariaDescribedBy = computed(() => {
  const ids: string[] = [];
  const caller = attrs['aria-describedby'];
  if (typeof caller === 'string' && caller !== '') ids.push(caller);
  if (props.description) ids.push(descriptionId);
  if (props.status?.message) ids.push(statusMessageId);
  if (showsDisabledMessage.value && disabledMessageTooltip.describedBy) ids.push(disabledMessageTooltip.describedBy);
  return ids.length > 0 ? ids.join(' ') : undefined;
});
/** FieldLabel（官方 FieldLabel 复用）的 props；labelID 不传（Switch 无组标签）。 */
const labelBindings = computed(() => ({
  label: props.label,
  inputID: inputId,
  isLabelHidden: props.isLabelHidden,
  isDisabled: props.isDisabled,
  isOptional: props.isOptional,
  isRequired: props.isRequired,
  labelIcon: props.labelIcon,
  labelTooltip: props.labelTooltip,
  description: props.description,
  descriptionID: descriptionId,
}));

// ---------------------------------------------------------------------------
// attrs 路由（官方：class/style/xstyle → 根；aria-* 两个连线 → input；其余 → 根）
// ---------------------------------------------------------------------------
const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);
const rootRestAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class' || key === 'style') continue;
    if (key === 'aria-describedby' || key === 'aria-labelledby') continue;
    if (key === 'onChange' || key === 'onUpdate:value') continue;
    if (key === 'onFocus' || key === 'onBlur') continue;
    out[key] = value;
  }
  // 官方在 `{...rest}` 之后显式撤下禁用时的三个处理器。
  if (props.isDisabled) {
    delete out.onClick;
    delete out.onKeyDown;
    delete out.onKeyUp;
  }
  return out;
});

const rowEl = useTemplateRef<HTMLElement>('rowEl');
const inputEl = useTemplateRef<HTMLInputElement>('inputEl');
watch(rowEl, el => { disabledMessageTooltip.interactionRef(el); }, {flush: 'post'});
watch(inputEl, el => { disabledMessageTooltip.positionRef(el); }, {flush: 'post'});
const trackEl = useTemplateRef<HTMLElement>('trackEl');
const surfaceEl = useTemplateRef<HTMLElement>('surfaceEl');
// 官方 `useIsomorphicLayoutEffect` 里直接
// `watchHitArea(surface, insets => writeHitInsets(surface, insets))`：insets 写到
// surface（`.astryx-switch-field__wrapper`）上，隐藏 input 在 coarse 下按它们
// 扩大（CSS 已就位）。禁用开关什么都不观察。
useRawHitAreaWatch(surfaceEl, () => !props.isDisabled);
const thumbEl = useTemplateRef<HTMLElement>('thumbEl');

const inputAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  out['id'] = inputId;
  out['type'] = 'checkbox';
  out['role'] = 'switch';
  if (!props.isDisabled && props.htmlName != null) out['name'] = props.htmlName;
  out['checked'] = isOn.value;
  if (props.isDisabled) out['aria-disabled'] = 'true';
  if (props.isDisabled) out['form'] = '';
  if (props.isRequired) out['required'] = true;
  if (props.isRequired) out['aria-required'] = 'true';
  const labelledBy = attrs['aria-labelledby'];
  if (typeof labelledBy === 'string' && labelledBy !== '') {
    out['aria-labelledby'] = labelledBy;
  }
  const describedBy = ariaDescribedBy.value;
  if (describedBy != null) out['aria-describedby'] = describedBy;
  if (props.status?.type === 'error') out['aria-invalid'] = 'true';
  else if (props.isRequired) out['aria-invalid'] = 'false';
  if (isBusy.value) out['aria-busy'] = 'true';
  return out;
});

/** 官方 `<input>` 内联样式只有一个 transform 变量（StyleX 编译形态，ADR-4）。 */
const inputStyle = computed<CSSProperties>(
  () =>
    ({
      '--astryx-switch-input-transform': 'translate(-50%, -50%)',
    }) as CSSProperties,
);

function restoreNativeChecked(): void {
  void nextTick(() => {
    const el = inputEl.value;
    if (el) el.checked = isOn.value;
  });
}

// ---------------------------------------------------------------------------
// change 行为
// ---------------------------------------------------------------------------
async function handleChange(event: Event): Promise<void> {
  if (props.isDisabled || isBusy.value) {
    restoreNativeChecked();
    return;
  }
  const checked = (event.target as HTMLInputElement).checked;
  const changeEvent = textChangeEvent(event) as SwitchChangeEvent;
  emit('change', checked, changeEvent);
  setValue(checked);
  const action = props.changeAction;
  if (action && !changeEvent.defaultPrevented) {
    const revision = ++actionRevision;
    optimistic.value = checked;
    try {
      await action(checked, changeEvent);
    } finally {
      if (revision === actionRevision) optimistic.value = null;
      restoreNativeChecked();
    }
  } else {
    restoreNativeChecked();
  }
}
function handleFocus(event: FocusEvent): void {
  props.onFocus?.(event as SwitchFocusEvent);
  (attrs.onFocus as ((event: FocusEvent) => void) | undefined)?.(event);
}
function handleBlur(event: FocusEvent): void {
  props.onBlur?.(event as SwitchFocusEvent);
  (attrs.onBlur as ((event: FocusEvent) => void) | undefined)?.(event);
}

// ---------------------------------------------------------------------------
// 主题类 / 数据属性 / 动态宽度
// ---------------------------------------------------------------------------
const themed = computed(() =>
  themeProps('switch-field', {
    labelPosition: props.labelPosition !== 'end' ? props.labelPosition : undefined,
    labelSpacing: props.labelSpacing !== 'hug' ? props.labelSpacing : undefined,
  }),
);
const rootThemeData = computed(() => {
  const {class: _class, ...data} = themed.value;
  return data as Record<string, unknown>;
});
const trackThemeData = computed(() => {
  const {class: _class, ...data} = themeProps('switch', {
    checked: isOn.value ? 'checked' : null,
    disabled: props.isDisabled ? 'disabled' : null,
    size: props.size,
  });
  return data as Record<string, unknown>;
});
const thumbThemeData = computed(() => {
  const {class: _class, ...data} = themeProps('switch-thumb', {
    checked: isOn.value ? 'checked' : null,
    size: props.size,
  });
  return data as Record<string, unknown>;
});

const widthStyle = computed<CSSProperties | undefined>(() => {
  if (props.width == null) return undefined;
  const value =
    typeof props.width === 'number' ? `${props.width}px` : String(props.width);
  return {'--astryx-switch-field-width': value} as CSSProperties;
});

const rootClass = computed(() =>
  cx(
    themed.value.class,
    props.width != null && 'astryx-switch-field--sized',
    props.className,
    callerClass.value,
  ),
);
const rootAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {...rootThemeData.value};
  Object.assign(out, rootRestAttrs.value);
  const style = toStyle(widthStyle.value, props.xstyle as XStyle, props.style, callerStyle.value);
  if (style != null) out['style'] = style;
  return out;
});

const rowClass = computed(() =>
  cx(
    props.isLabelHidden && 'astryx-switch-field__row--label-hidden',
    props.labelSpacing === 'spread' && 'astryx-switch-field__row--spread',
    !props.isDisabled && 'astryx-switch-field__row--scope',
    !props.isDisabled && 'astryx-switch-field__row--press-alpha',
    !props.isDisabled && 'astryx-switch-field__row--pressed-layered',
  ),
);
const rowAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  if (!props.isDisabled) {
    Object.assign(out, pressable);
    out['data-astryx-press-holds-drag'] = '';
  }
  return out;
});

const trackClass = computed(() =>
  cx(
    `astryx-switch--${props.size}`,
    isOn.value ? 'astryx-switch--on' : 'astryx-switch--off',
    props.isDisabled && 'astryx-switch--disabled',
    props.isDisabled && !isOn.value && 'astryx-switch--disabled-off',
  ),
);
const thumbClass = computed(() =>
  cx(
    isOn.value
      ? `astryx-switch-thumb--${props.size}-on`
      : `astryx-switch-thumb--${props.size}-off`,
    isOn.value ? 'astryx-switch-thumb--on' : 'astryx-switch-thumb--off',
  ),
);
const inputClass = computed(() =>
  cx(
    props.isDisabled && 'astryx-switch-field__input--disabled',
    isBusy.value && 'astryx-switch-field__input--busy',
  ),
);

// ---------------------------------------------------------------------------
// 触摸/按压表现（官方 useSwitchTouch）：按住抬升、拖拽跟手、flip 阈值、
// 弹簧回弹、颜色交叉淡化驱动。部件一直渲染，hook 只挂动画与监听。
// ---------------------------------------------------------------------------
/** 官方 TRACK_SIZE（与 trackSizeStyles / 轨道 CSS 的 box 同源）。 */
const TRACK_SIZE = {sm: [32, 20], md: [40, 24]} as const;
/** 官方 THUMB_SIZE：各状态拇指圆的默认直径，px。 */
const THUMB_SIZE = {
  sm: {off: 14, on: 16},
  md: {off: 16, on: 20},
} as const;

/** 轨道在某个值下的状态（类名 + data-*，供另一状态的填充色读取）。 */
function trackStateFor(on: boolean): TrackState {
  const themed = themeProps('switch', {
    checked: on ? 'checked' : null,
    disabled: props.isDisabled ? 'disabled' : null,
    size: props.size,
  });
  const {class: themeClass, ...data} = themed;
  return trackStateOf({
    className: cx(
      themeClass,
      `astryx-switch--${props.size}`,
      on ? 'astryx-switch--on' : 'astryx-switch--off',
      props.isDisabled && 'astryx-switch--disabled',
      props.isDisabled && !on && 'astryx-switch--disabled-off',
    ),
    ...data,
  });
}
const otherTrack = computed(() => trackStateFor(!isOn.value));

useSwitchTouch(
  {
    surface: surfaceEl,
    input: inputEl,
    thumb: thumbEl,
    track: trackEl,
  },
  () => ({
    isOn: isOn.value,
    isInteractive: !props.isDisabled && !isBusy.value,
    isDisabled: props.isDisabled,
    trackSize: TRACK_SIZE[props.size] as readonly [number, number],
    thumbSize: THUMB_SIZE[props.size],
    otherTrackProps: otherTrack.value as unknown as object,
    layoutKey: () => [props.labelPosition, props.size],
  }),
);

defineExpose({
  /** 官方 ref 转发到原生 `<input>`；Vue 版暴露为 `el`。 */
  el: inputEl,
  track: trackEl,
  focus: () => inputEl.value?.focus(),
  blur: () => inputEl.value?.blur(),
});
</script>



<style>
@layer astryx-base {
  /* ==========================================================================
   * Switch.tsx stylex.create —— 逐条照抄官方声明
   * ======================================================================== */
  .astryx-switch-field__row {
    display: flex;
    align-items: center;
    gap: var(--_switch-field-gap, var(--spacing-2));
  }
  .astryx-switch-field__row--label-hidden {
    gap: 0;
  }
  .astryx-switch-field__row--spread {
    justify-content: space-between;
    width: 100%;
  }
  /* 官方 dynamicStyles.width（Switch.tsx：`width: (width) => ({width})`）：
     数字补 px / 字符串原样，作为 CSS 变量 + 类规则落到根（ADR-4 形态）。 */
  .astryx-switch-field--sized {
    width: var(--astryx-switch-field-width);
  }

  /* 官方把 `styles.statusGap`（marginTop: spacing-2）作为 FieldStatus 的 xstyle
     最后应用；Vue 侧 FieldStatus.vue 的 `[data-variant='attached']`(0,2,0)
     margin-top 会反压单类规则 → 复合选择器（0,3,0）表达覆盖方向。 */
  .astryx-field-status.astryx-switch-field__status[data-variant] {
    margin-top: var(--spacing-2);
  }
  .astryx-switch-field__wrapper {
    position: relative;
    display: flex;
    align-items: center;
    flex-shrink: 0;
    isolation: isolate;
  }
  .astryx-switch-field__wrapper--interactive {
    touch-action: pan-y pinch-zoom;
  }
  .astryx-switch-field__input {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    opacity: 0;
    cursor: pointer;
    z-index: 1;
    /* 官方 rtlStyles.centerInline('-50%') 的静态值；触摸条件在下方覆盖。 */
    transform: translate(-50%, -50%);
  }
  .astryx-switch-field__input:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-switch-field__input--disabled {
    cursor: default;
  }
  .astryx-switch-field__input--busy {
    pointer-events: none;
  }
  @media (pointer: coarse) {
    .astryx-switch-field__input {
      width: calc(100% + var(--astryx-hit-inset-left, 0px) + var(--astryx-hit-inset-right, 0px));
      height: calc(100% + var(--astryx-hit-inset-top, 0px) + var(--astryx-hit-inset-bottom, 0px));
      transform: translate(calc(-50% + (var(--astryx-hit-inset-right, 0px) - var(--astryx-hit-inset-left, 0px)) / 2), calc(-50% + (var(--astryx-hit-inset-bottom, 0px) - var(--astryx-hit-inset-top, 0px)) / 2));
    }
  }

  /* ---- 轨道 ---- */
  .astryx-switch {
    display: flex;
    align-items: center;
    container-type: size;
    border-radius: var(--radius-full);
    transition-property: background-color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    box-sizing: border-box;
    border-width: 0;
    border-style: none;
    outline: none;
  }
  .astryx-switch--sm {
    width: 32px;
    height: 20px;
    padding: 2px;
  }
  .astryx-switch--md {
    width: 40px;
    height: 24px;
    padding: 4px;
  }
  @media (pointer: coarse) {
    .astryx-switch {
      position: relative;
      isolation: isolate;
    }
    .astryx-switch--sm,
    .astryx-switch--md {
      padding: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-switch {
      transition-duration: 0;
    }
    .astryx-switch-thumb {
      transition-duration: 0;
    }
  }
  @media (forced-colors: active) {
    .astryx-switch {
      border-width: 1px;
      border-style: solid;
      border-color: CanvasText;
    }
  }
  .astryx-switch--off {
    background-color: var(--color-background-gray);
  }
  .astryx-switch--on {
    background-color: var(--color-accent);
  }
  @media (forced-colors: active) {
    .astryx-switch--off {
      background-color: Canvas;
    }
    .astryx-switch--on {
      background-color: Highlight;
    }
  }
  @media (hover: hover) and (forced-colors: none) {
    .astryx-switch-field__row--scope:hover .astryx-switch--off {
      background-color: color-mix(in srgb, var(--color-background-gray), var(--color-tint-hover) 5%);
    }
    .astryx-switch-field__row--scope:hover .astryx-switch--on {
      background-color: color-mix(in srgb, var(--color-accent), var(--color-tint-hover) 15%);
    }
  }
  .astryx-switch--disabled {
    opacity: 0.5;
  }
  @media (forced-colors: active) {
    .astryx-switch--disabled {
      border-color: GrayText;
    }
  }
  .astryx-switch--disabled-off {
    background-color: var(--color-background-gray);
  }
  /* 鼠标按压：按压画叠在轨道填充之上（触摸由 ::before 画）。 */
  @media (forced-colors: none) {
    .astryx-switch-field__row--scope:active .astryx-switch {
      background-image: linear-gradient(var(--color-overlay-pressed), var(--color-overlay-pressed));
    }
    @media (pointer: coarse) {
      .astryx-switch-field__row--scope:active .astryx-switch {
        background-image: none;
      }
    }
  }
  /* 触摸按压层（::before）：只有按住 / 淡出时存在。 */
  .astryx-switch::before {
    position: absolute;
    inset: 0;
    z-index: 1;
    border-radius: inherit;
    pointer-events: none;
  }
  @media (forced-colors: none) {
    .astryx-switch::before {
      background-color: var(--color-overlay-pressed);
    }
  }
  @media (pointer: coarse) {
    .astryx-switch-field__row--scope[data-astryx-press='on']
      .astryx-switch::before,
    .astryx-switch-field__row--scope[data-astryx-press='fading']
      .astryx-switch::before {
      content: '';
    }
    .astryx-switch-field__row--scope[data-astryx-press='on']
      .astryx-switch::before {
      opacity: 1;
    }
    .astryx-switch-field__row--scope[data-astryx-press='fading']
      .astryx-switch::before {
      opacity: 0;
      animation-name: astryx-switch-press-release;
      animation-duration: var(--duration-exit);
      animation-timing-function: var(--ease-exit);
      animation-fill-mode: both;
    }
    @media (prefers-reduced-motion: reduce) {
      .astryx-switch-field__row--scope[data-astryx-press='fading']
        .astryx-switch::before {
        animation-duration: min(var(--duration-exit), 200ms);
      }
    }
  }
  /* 触摸颜色交叉淡化层（::after）。 */
  .astryx-switch::after {
    content: '';
    display: none;
    position: absolute;
    inset: 0;
    z-index: 0;
    border-radius: inherit;
    pointer-events: none;
    opacity: 0;
    background-color: var(--_switch-fade-fill, transparent);
  }
  @media (pointer: coarse) {
    .astryx-switch::after {
      display: block;
      will-change: var(--astryx-motion-will-change-after, auto);
    }
  }
  /* 焦点环：可聚焦 input 是轨道的前一个兄弟（官方 switchFocusInput 标记）。 */
  .astryx-switch-field__input:focus-visible ~ .astryx-switch {
    outline: var(--focus-outline-width) var(--focus-outline-style) var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* ---- 拇指 ---- */
  .astryx-switch-thumb {
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    transition-property: transform, width, height;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }
  @media (pointer: coarse) {
    .astryx-switch-thumb {
      position: absolute;
      inset-block: 0;
      margin-block: auto;
      z-index: 2;
      pointer-events: none;
      transition-property: none;
    }
  }
  /* 关态尺寸 / 位置：鼠标下从轨道 padding 落位（50cqb - 50%）。
     触摸下用 inset 居中（每端的空白与上下相同）。 */
  .astryx-switch-thumb--sm-off {
    width: var(--_switch-thumb-width, 14px);
    height: var(--_switch-thumb-height, 14px);
    transform: translateX(calc(50cqb - 50%));
  }
  .astryx-switch-thumb--md-off {
    width: var(--_switch-thumb-width, 16px);
    height: var(--_switch-thumb-height, 16px);
    transform: translateX(calc(50cqb - 50%));
  }
  :is([dir='rtl'] *) .astryx-switch-thumb--sm-off {
    transform: translateX(calc(-1 * calc(50cqb - 50%)));
  }
  :is([dir='rtl'] *) .astryx-switch-thumb--md-off {
    transform: translateX(calc(-1 * calc(50cqb - 50%)));
  }
  .astryx-switch-thumb--sm-on {
    width: var(--_switch-thumb-width, 16px);
    height: var(--_switch-thumb-height, 16px);
    transform: translateX(calc(100cqi - 50cqb - 50%));
  }
  .astryx-switch-thumb--md-on {
    width: var(--_switch-thumb-width, 20px);
    height: var(--_switch-thumb-height, 20px);
    transform: translateX(calc(100cqi - 50cqb - 50%));
  }
  :is([dir='rtl'] *) .astryx-switch-thumb--sm-on {
    transform: translateX(calc(-1 * calc(100cqi - 50cqb - 50%)));
  }
  :is([dir='rtl'] *) .astryx-switch-thumb--md-on {
    transform: translateX(calc(-1 * calc(100cqi - 50cqb - 50%)));
  }
  @media (pointer: coarse) {
    .astryx-switch-thumb--sm-off,
    .astryx-switch-thumb--md-off,
    .astryx-switch-thumb--sm-on,
    .astryx-switch-thumb--md-on {
      transform: none;
    }
    .astryx-switch-thumb--sm-off {
      inset-inline-start: calc(50cqb - var(--_switch-thumb-width, 14px) / 2);
    }
    .astryx-switch-thumb--md-off {
      inset-inline-start: calc(50cqb - var(--_switch-thumb-width, 16px) / 2);
    }
    .astryx-switch-thumb--sm-on {
      inset-inline-start: auto;
      inset-inline-end: calc(50cqb - var(--_switch-thumb-width, 16px) / 2);
    }
    .astryx-switch-thumb--md-on {
      inset-inline-start: auto;
      inset-inline-end: calc(50cqb - var(--_switch-thumb-width, 20px) / 2);
    }
  }
  .astryx-switch-thumb--off,
  .astryx-switch-thumb--on {
    background-color: var(--color-background-surface);
  }
  @media (forced-colors: active) {
    .astryx-switch-thumb--off {
      background-color: CanvasText;
    }
    .astryx-switch-thumb--on {
      background-color: HighlightText;
    }
  }
  @media (forced-colors: none) {
    .astryx-switch-field__row--scope:active .astryx-switch-thumb {
      background-image: linear-gradient(var(--color-overlay-pressed), var(--color-overlay-pressed));
    }
    @media (pointer: coarse) {
      .astryx-switch-field__row--scope:active .astryx-switch-thumb {
        background-image: none;
      }
    }
  }
  /* 触摸按压层（拇指 ::before）与抬升阴影层（::after）。 */
  .astryx-switch-thumb::before {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
  }
  @media (forced-colors: none) {
    .astryx-switch-thumb::before {
      background-color: var(--color-overlay-pressed);
    }
  }
  @media (pointer: coarse) {
    .astryx-switch-field__row--scope[data-astryx-press='on']
      .astryx-switch-thumb::before,
    .astryx-switch-field__row--scope[data-astryx-press='fading']
      .astryx-switch-thumb::before {
      content: '';
    }
    .astryx-switch-field__row--scope[data-astryx-press='on']
      .astryx-switch-thumb::before {
      opacity: 1;
    }
    .astryx-switch-field__row--scope[data-astryx-press='fading']
      .astryx-switch-thumb::before {
      opacity: 0;
      animation-name: astryx-switch-press-release;
      animation-duration: var(--duration-exit);
      animation-timing-function: var(--ease-exit);
      animation-fill-mode: both;
    }
    @media (prefers-reduced-motion: reduce) {
      .astryx-switch-field__row--scope[data-astryx-press='fading']
        .astryx-switch-thumb::before {
        animation-duration: min(var(--duration-exit), 200ms);
      }
    }
  }
  .astryx-switch-thumb::after {
    content: '';
    display: none;
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    opacity: 0;
    box-shadow: var(--shadow-low);
  }
  @media (pointer: coarse) {
    .astryx-switch-thumb::after {
      display: block;
      will-change: var(--astryx-motion-will-change-after, auto);
    }
  }
  .astryx-switch-field__row--pressed-layered {
    animation-name: none;
  }
  @keyframes astryx-switch-press-release {
    from {
      opacity: 1;
    }
    to {
      opacity: 0;
    }
  }

  /* ---- 标签列 ---- */
  .astryx-switch-field__label-wrapper {
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .astryx-switch-field__label-wrapper--sm {
    min-height: 20px;
  }
  .astryx-switch-field__label-wrapper--md {
    min-height: 24px;
  }
  .astryx-switch-field__description {
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
  }
}
</style>
