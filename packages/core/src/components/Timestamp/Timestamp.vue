<template>
  <Text
    v-if="isValidDate"
    :type="type"
    :size="size"
    :color="color"
    :weight="weight"
    :xstyle="xstyle"
    :class="timestampClass"
    :style="timestampStyle"
    :data-format="effectiveFormat">
    <component v-if="isLinked" :is="linkComponent" ref="linkEl" v-bind="linkProps">
      <time ref="timeEl" v-bind="timeProps" :datetime="isoString">{{ displayText }}</time>
    </component>
    <time v-else ref="timeEl" v-bind="timeProps" :datetime="isoString">{{ displayText }}</time>
  </Text>
  <TimestampHoverCard
    v-if="isCardMounted && showTooltip"
    :lines="lines"
    :label="cardLabel"
    :trigger-el="triggerEl"
    @card-open-change="handleCardOpenChange" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Timestamp/Timestamp.tsx（602 行）

/**
 * @file Timestamp.vue
 * @input props：value / format / timezoneID / autoThreshold / hasTooltip /
 *   tooltipEntries / isTimezoneShown / isLive / type / size / color / weight
 * @output 语义 <time datetime="ISO 8601"> 包裹在 Text 中；支持相对 / 绝对 / auto 格式，
 *   服务端与首帧按官方规则渲染 UTC 全量日期（hydration 稳定），客户端挂载后切到真实形态。
 * @position 日期时间展示；hover 卡片由 TimestampHoverCard 经 HoverCard 的低层
 *   `useHoverCard()` 挂到既有 `<time>` 上（不改 DOM），内容在
 *   TimestampHoverCardContent。
 *
 * 本地化：locale 走共享 `useLocale()`（无 Provider 时 'en'），历法走
 * `useCalendarSystem(undefined, 'Timestamp')`（Provider calendar；无 Provider 时 gregory），
 * 相对/详情文案走 `useComponentTranslator`（`generated-english/Timestamp`），与官方一致。
 */

import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
  watch,
  type CSSProperties,
} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import {Text} from '../Text';
import {focusOutlineProps} from '../../utils/focusOutline';
import {computeTargetAndRel} from '../Link/computeTargetAndRel';
import {isSafeDestination} from '../Link/safeUrl';
import {useLinkComponent} from '../Link/useLinkComponent';
import {
  registerEnglishFallback,
  useCalendarSystem,
  useComponentTranslator,
  useLocale,
} from '../../i18n';
import english from '../../i18n/generated-english/Timestamp/Timestamp.generated';
import type {
  TimestampFormat,
  TimestampProps,
  TimestampTooltipLine,
} from './Timestamp.types';
import type {InstantFormat} from './Timestamp.format';
import {
  formatInstant,
  formatRelativeTime,
  formatTooltipLines,
  formatZoneName,
  resolveTimezoneID,
} from './Timestamp.format';
import TimestampHoverCard from './TimestampHoverCard.vue';

defineOptions({name: 'AstryxTimestamp', inheritAttrs: false});
registerEnglishFallback(english);

const props = withDefaults(defineProps<TimestampProps>(), {
  format: 'auto',
  autoThreshold: 7 * 86_400,
  hasTooltip: true,
  isTimezoneShown: false,
  isLive: false,
  type: 'supporting',
  color: 'secondary',
});

// 官方 `const locale = useLocale();`（Provider 感知；无 Provider 时 'en'）。
const locale = useLocale();
const calendar = useCalendarSystem(undefined, 'Timestamp');
const t = useComponentTranslator();

const MINUTE = 60;
const HOUR = 3600;
const DAY = 86_400;

const attrs = useAttrs();
const {
  class: attrsClass,
  style: attrsStyle,
  ...rest
} = attrs as Record<string, unknown>;

const timeEl = ref<HTMLTimeElement | null>(null);
defineExpose({el: timeEl});

const isLinked = computed(() => props.href != null && isSafeDestination(props.href));
const linkComponent = useLinkComponent(computed(() => props.as));
const linkEl = ref<{$el: HTMLElement} | null>(null);
const triggerEl = computed(() => isLinked.value ? linkEl.value?.$el ?? null : timeEl.value);

// ---------------------------------------------------------------------------
// SSR / 首帧时钟（官方 useSyncExternalStore：服务端 false，客户端 true）
// ---------------------------------------------------------------------------
const now = ref<Date | null>(null);

function isAbsoluteFormat(format: TimestampFormat): boolean {
  return format !== 'relative' && format !== 'relative_short' && format !== 'auto';
}

function isRelativeFormat(
  format: TimestampFormat,
): format is 'relative' | 'relative_short' {
  return format === 'relative' || format === 'relative_short';
}

const needsClock = computed(() => !isAbsoluteFormat(props.format));
const isClockPending = computed(() => needsClock.value && now.value === null);

// ---------------------------------------------------------------------------
// value 解析（官方 parseValue）
// ---------------------------------------------------------------------------
function parseValue(value: string | number): Date {
  if (typeof value === 'number') {
    // Unix seconds are < 1e12 until ~2286；更大的数字按毫秒处理。
    return new Date(value < 1e12 ? value * 1000 : value);
  }
  return new Date(value);
}

const date = computed(() => parseValue(props.value));
const isValidDate = computed(() => !Number.isNaN(date.value.getTime()));
const isoString = computed(() =>
  isValidDate.value ? date.value.toISOString() : '',
);

const diffSeconds = computed(() =>
  now.value === null
    ? 0
    : Math.round((now.value.getTime() - date.value.getTime()) / 1000),
);

const effectiveFormat = computed<TimestampFormat>(() => {
  if (isClockPending.value) {
    return 'date_time';
  }
  if (props.format === 'auto') {
    return Math.abs(diffSeconds.value) <= props.autoThreshold
      ? 'relative'
      : 'date_time';
  }
  return props.format;
});

const timezoneID = computed(() => resolveTimezoneID(props.timezoneID, 'timezoneID'));

// ---------------------------------------------------------------------------
// 文本（官方 displayText / fullAbsoluteText / fullAbsoluteSpokenText）
// ---------------------------------------------------------------------------
const displayText = computed(() => {
  if (!isValidDate.value) return '';
  const format = effectiveFormat.value;
  if (format === 'relative') {
    return formatRelativeTime(date.value, now.value ?? date.value, locale.value, 'long');
  }
  if (format === 'relative_short') {
    return formatRelativeTime(date.value, now.value ?? date.value, locale.value, 'narrow');
  }
  if (isAbsoluteFormat(format)) {
    return formatInstant(date.value, format as InstantFormat, locale.value, {
      // 水合前的占位是 Gregorian / UTC（带时区名），与官方逐字节一致。
      ...(isClockPending.value
        ? {timeZone: 'UTC', isTimezoneShown: true}
        : {
            timeZone: timezoneID.value,
            isTimezoneShown: props.isTimezoneShown,
            calendar: calendar.value,
          }),
    });
  }
  return '';
});

const fullAbsoluteSpokenText = computed(() =>
  isValidDate.value
    ? formatInstant(date.value, 'full', locale.value, {
        timeZone: undefined,
        timeZoneNameStyle: 'long',
        calendar: calendar.value,
      })
    : '',
);

/** 官方 `t('@astryx.timestamp.relativeLabel', {relative, date})` = "{relative}, {date}"。 */
const ariaLabelText = computed(() =>
  fullAbsoluteSpokenText.value === ''
    ? ''
    : t('@astryx.timestamp.relativeLabel', {
        relative: displayText.value,
        date: fullAbsoluteSpokenText.value,
      }),
);

// ---------------------------------------------------------------------------
// hover 卡片（官方 TimestampHoverCard：多时区行 + 复制）
// ---------------------------------------------------------------------------
const entries = computed(() =>
  props.tooltipEntries !== undefined && props.tooltipEntries.length > 0
    ? props.tooltipEntries
    : undefined,
);

// 绝对格式原本没有悬停面；消费者显式配了 tooltipEntries 时也要打开
// （否则 format 会静默吞掉另一个 prop 的输出）。没有 entries 时与旧条件完全一致。
const showTooltip = computed(
  () =>
    isValidDate.value &&
    props.hasTooltip &&
    (isRelativeFormat(effectiveFormat.value) || entries.value !== undefined),
);

// 官方 React.lazy/Suspense：卡片模块在客户端挂载后才解析。Vue 版在 onMounted
// 之后才渲染卡片，SSR 关闭态 DOM 与官方完全一致（官方 SSR 的 fallback 为 null）。
const isCardMounted = ref(false);

/** 打开中的卡片 id（官方 `openCardId`），供 `<time>` 的 aria-controls 指向。 */
const openCardId = ref<string | null>(null);
watch(triggerEl, () => { openCardId.value = null; });
const linkProps = computed(() => ({
  href: props.href,
  ...computeTargetAndRel(props.target, props.rel),
  ...focusOutlineProps.focusVisible('astryx-timestamp__link'),
  ...(showTooltip.value ? {
    'aria-haspopup': 'dialog' as const,
    'aria-expanded': openCardId.value != null,
    'aria-controls': openCardId.value ?? undefined,
  } : {}),
}));

function handleCardOpenChange(cardId: string | null): void {
  openCardId.value = cardId;
}

// 卡片卸载时不会上报 hide：没有卡片就忘掉它的 id，避免 <time> 指向已消失的元素。
watch(showTooltip, visible => {
  if (!visible) openCardId.value = null;
});

const cardLabel = computed(() => t('@astryx.timestamp.detailsLabel'));

/** 卡片可见的完整绝对时间（官方 `fullAbsoluteText`：保留紧凑时区缩写）。 */
const fullAbsoluteText = computed(() =>
  isValidDate.value
    ? formatInstant(date.value, 'full', locale.value, {
        timeZone: undefined,
        calendar: calendar.value,
      })
    : '',
);

/**
 * 卡片逐行内容（官方 Timestamp.tsx 的 `lines`）：
 * 配置了 tooltipEntries 就逐行格式化；否则单行默认卡片 = 宿主时区的完整绝对时间，
 * 可复制。
 */
const lines = computed<ReadonlyArray<TimestampTooltipLine>>(() =>
  entries.value === undefined
    ? [
        {
          value: fullAbsoluteText.value,
          zoneName: isValidDate.value
            ? formatZoneName(date.value, locale.value)
            : '',
          isCopyable: true,
        },
      ]
    : formatTooltipLines(
        date.value,
        entries.value,
        locale.value,
        calendar.value,
        timezoneID.value,
      ),
);

// ---------------------------------------------------------------------------
// 根 Text 的属性（官方 mergeProps(themeProps('timestamp', {format}), {className, style})）
// ---------------------------------------------------------------------------
const timestampClass = computed(() =>
  cx(
    themeProps('timestamp', {format: effectiveFormat.value}).class,
    props.className,
    attrsClass as string | undefined,
  ),
);

const timestampStyle = computed<CSSProperties | undefined>(() =>
  toStyle(props.style, attrsStyle as CSSProperties | undefined),
);

// ---------------------------------------------------------------------------
// <time> 的属性（官方属性顺序：dateTime/data-testid/stylex/rest/aria-label/tabIndex/popup）
// ---------------------------------------------------------------------------
const timeProps = computed<Record<string, unknown>>(() => {
  const callerAriaLabel = rest['aria-label'];
  const callerTabIndex = rest['tabIndex'] ?? rest['tabindex'];
  const out: Record<string, unknown> = {class: 'astryx-timestamp__time'};
  Object.assign(out, rest);
  out.datetime = isoString.value;
  // 官方显式把 `data-testid` prop 传给 <time>（其余 data-* 走 rest 透传）。
  // 注意：Vue 类型 props 的 kebab key 在运行期被驼峰化（"data-testid" → "dataTestid"）。
  const testId =
    (props as Record<string, unknown>)['data-testid'] ??
    (props as Record<string, unknown>)['dataTestid'];
  if (testId !== undefined) {
    out['data-testid'] = testId;
  }
  // 相对格式的不可见全量时间名（调用方自己的 aria-label 优先）
  if (
    isRelativeFormat(effectiveFormat.value) &&
    ariaLabelText.value !== '' &&
    callerAriaLabel == null
  ) {
    out['aria-label'] = ariaLabelText.value;
  }
  // 卡片附加时给裸 <time> 加 tab 停止位（调用方自己的 tabIndex 优先）
  if (showTooltip.value && !isLinked.value && callerTabIndex == null) {
    out.tabindex = 0;
  }
  // <time> 是 role-less 触发器：不支持 aria-haspopup / aria-expanded，只能在卡片
  // 打开时用 aria-controls 指向它（调用方自己的 ids 在前，官方 labelledTriggerAttributes）。
  if (showTooltip.value && !isLinked.value && openCardId.value != null) {
    const own = rest['aria-controls'];
    out['aria-controls'] =
      typeof own === 'string' && own !== ''
        ? `${own} ${openCardId.value}`
        : openCardId.value;
  }
  return out;
});

// ---------------------------------------------------------------------------
// 客户端时钟 + 实时刷新（官方 useLiveInterval / focus hold 的简化等价物）
// ---------------------------------------------------------------------------
function getLiveInterval(diff: number): number {
  const absDiff = Math.abs(diff);
  if (absDiff < MINUTE) return 1000;
  if (absDiff < HOUR) return 30_000;
  if (absDiff < DAY) return 60_000;
  return 300_000;
}

const isLiveRelative = computed(
  () =>
    props.isLive &&
    isValidDate.value &&
    isRelativeFormat(effectiveFormat.value),
);

let liveTimer: ReturnType<typeof setInterval> | undefined;
let holdsRefresh = false;

function stopLiveTimer(): void {
  if (liveTimer !== undefined) {
    clearInterval(liveTimer);
    liveTimer = undefined;
  }
}

function startLiveTimer(): void {
  stopLiveTimer();
  if (!isLiveRelative.value) return;
  const interval = getLiveInterval(diffSeconds.value);
  liveTimer = setInterval(() => {
    if (!holdsRefresh) {
      now.value = new Date();
    }
  }, interval);
}

/** 官方 focusIsNamedBy 的简化等价物：聚焦在 time 本身或其所在 label 的控件上时暂缓刷新。 */
function syncHold(): void {
  const time = timeEl.value;
  if (time == null) return;
  const doc = time.ownerDocument;
  const focused = doc.activeElement;
  const holds =
    focused === time ||
    (focused != null && focused.contains(time)) ||
    time.closest('label')?.control === focused;
  if (holdsRefresh && !holds) {
    now.value = new Date();
  }
  holdsRefresh = holds;
}

function handleFocusSync(): void {
  if (isLiveRelative.value) syncHold();
}

onMounted(() => {
  if (needsClock.value) {
    now.value = new Date();
  }
  isCardMounted.value = true;
  document.addEventListener('focusin', handleFocusSync);
  document.addEventListener('focusout', handleFocusSync);
});

onBeforeUnmount(() => {
  stopLiveTimer();
  document.removeEventListener('focusin', handleFocusSync);
  document.removeEventListener('focusout', handleFocusSync);
});

watch(isLiveRelative, startLiveTimer, {immediate: false});
watch(
  [() => props.format, () => props.value],
  () => {
    if (needsClock.value && now.value === null) now.value = new Date();
  },
);
</script>

<style>
@layer astryx-base {
  /* 官方 Timestamp.tsx styles.time（<time> 重置为继承排版） */
  .astryx-timestamp__link {
    color: inherit;
    text-decoration: none;
  }
  @media (hover: hover) {
    .astryx-timestamp__link:hover:where(:not(:disabled,[aria-disabled="true"])) {
      text-decoration: underline;
    }
  }
  .astryx-timestamp__time {
    display: inline;
    font-family: inherit;
    font-style: normal;
    font-size: inherit;
    line-height: inherit;
    color: inherit;
    font-weight: inherit;
  }

  /* ------------------------------------------------------------------------
   * 官方 TimestampHoverCard.tsx 的声明（由 TimestampHoverCardContent.vue 的
   * <dl> 标记使用。类名为内部类，不参与 L2 比较。）
   * ---------------------------------------------------------------------- */
  .astryx-timestamp__hover-card {
    display: grid;
    align-items: center;
    column-gap: var(--spacing-4);
    row-gap: var(--spacing-2);
    margin: 0;
    padding: 0;
  }
  .astryx-timestamp__hover-card-row {
    display: contents;
  }
  .astryx-timestamp__hover-card-label {
    color: var(--color-text-secondary);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-weight: var(--font-weight-normal);
    margin: 0;
    padding: 0;
    white-space: nowrap;
  }
  .astryx-timestamp__hover-card-value {
    color: var(--color-text-primary);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    font-weight: var(--font-weight-normal);
    margin: 0;
    padding: 0;
    white-space: nowrap;
  }
  .astryx-timestamp__hover-card-value-cells {
    grid-column: span 2;
    display: flex;
    justify-content: space-between;
    grid-template-columns: subgrid;
    align-items: center;
  }
  @supports (grid-template-columns: subgrid) {
    .astryx-timestamp__hover-card-value-cells {
      display: grid;
    }
  }
  .astryx-timestamp__hover-card-action {
    display: flex;
    justify-content: flex-end;
    align-items: center;
  }
  .astryx-timestamp__hover-card--label-value-action {
    grid-template-columns: auto 1fr auto;
  }
  .astryx-timestamp__hover-card--label-value {
    grid-template-columns: auto 1fr;
  }
  .astryx-timestamp__hover-card--value-action {
    grid-template-columns: 1fr auto;
  }
  .astryx-timestamp__hover-card--value {
    grid-template-columns: 1fr;
  }
}
</style>
