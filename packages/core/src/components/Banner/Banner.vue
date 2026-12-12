<template>
  <RenderContent v-if="!isDismissed" v-slot="content">
    <div
      ref="rootEl"
      v-bind="frameProps()">

      <div v-bind="headerThemeProps" :class="headerClasses(content)">
        <div
          v-if="content.icon !== undefined"
          v-bind="iconWrapperThemeProps"
          class="astryx-banner__icon-wrapper"
          aria-hidden="true">
          <BannerContent :value="content.icon" />
        </div>
        <Icon
          v-else-if="defaultIconName"
          :icon="defaultIconName"
          size="md"
          color="inherit"
          class="astryx-banner-icon astryx-banner__icon"
          :data-status="status" />

        <div v-bind="messageThemeProps()" :class="['astryx-banner__message', content.end !== undefined && 'astryx-banner__message--with-end-content']">
          <div v-bind="titleThemeProps" :class="titleClasses">
            <slot name="title"><BannerContent :value="title" /></slot>
          </div>
          <template v-if="content.description !== undefined">{{ ' ' }}</template>
          <div v-if="content.description !== undefined" v-bind="descriptionThemeProps" :class="descriptionClasses">
            <BannerContent :value="content.description" />
          </div>
        </div>

        <div v-if="content.hasActions || content.hasToggle" class="astryx-banner__end-area" :style="endAreaStyle">
          <BannerContent v-if="content.end !== undefined" :value="content.end" />
          <Button
            v-if="content.hasToggle"
            variant="ghost"
            size="sm"
            :label="toggleLabel"
            :tooltip="toggleLabel"
            :icon="chevronIcon"
            :is-icon-only="true"
            :aria-expanded="isExpanded"
            :aria-controls="content.showChildren ? contentId : undefined"
            :class="statusControlClass"
            @click="handleToggleExpand" />
          <ButtonTooltipInName v-if="isDismissable">
          <Button
            variant="ghost"
            size="sm"
            :label="dismissName"
            :tooltip="dismissTooltip"
            :icon="closeIcon"
            :is-icon-only="true"
            :class="['astryx-banner-close', statusControlClass]"
            @click="handleDismiss" />
          </ButtonTooltipInName>
        </div>
      </div>


      <div
        v-if="content.showChildren"
        :id="content.hasToggle ? contentId : undefined"
        v-bind="contentThemeProps"
        :class="contentClasses">
        <BannerContent :value="content.children" />
      </div>
    </div>
  </RenderContent>
</template>

<script setup lang="ts">
import {ButtonTooltipInName} from '../Button/buttonTooltipInName';
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Banner/Banner.tsx（895 行）+ useCollapsible + index.ts

/**
 * @file Banner.vue
 * @input props：status / title / description / icon / isDismissable / dismissLabel /
 *   endContent / container / elevation / collapsible / xstyle，以及其余 attrs
 * @output 持久状态横幅：根 `.astryx-banner-frame`（data-container/data-elevation）、
 *   头部 `.astryx-banner`（data-container/data-status）、消息 `.astryx-banner-message`、
 *   标题/描述 `.astryx-banner-title`/`.astryx-banner-description`、
 *   内容区 `.astryx-banner-content`、关闭按钮 `.astryx-banner-close` 契约类
 * @position 核心实现
 *
 * 关键契约（官方逐条核对）：
 * - 状态只控制视觉：无状态底色时回落基础视觉（未知 status）；无 live-region role；
 * - `role="alert"` 时：根元素不输出 role，`aria-*` 与 role 移到**消息元素**；
 * - 关闭内部管理 dismissed 状态（即使没有 onDismiss）；关闭前把焦点还给进入前的元素；
 * - 可折叠：默认开、初始收起；`collapsible={false}` 时内容常驻、无开关/aria-expanded；
 * - 头部 end 区承载 `endContent`、可折叠开关、关闭按钮；edge-comp 负 margin
 *   通过 `:has(> [data-astryx-edge-comp]:first/last-child)`（官方 Layout 契约）；
 * - 内置控件（Button）复用已移植的 Button/Icon/Tooltip。
 */

import {computed, defineComponent, h, normalizeStyle, ref, useAttrs, useId, useSlots} from 'vue';
import type {CSSProperties, VNode, VNodeChild} from 'vue';
import {composeEventHandlers, cx, isRenderable, themeProps, toStyle} from '../../utils';
import type {ClassInput} from '../../utils';
import {resolveRenderableSlot} from '../../utils/renderableSlot';
import {Button} from '../Button';
import {isHTMLElement} from '../../composables';
import {useElementRef} from '../../composables/useMergedRefs';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Banner/Banner.generated';
import {Icon} from '../Icon';
import type {BannerContainer, BannerProps, BannerStatus, CollapsibleConfig} from './Banner.types';

defineOptions({name: 'Banner', inheritAttrs: false});

const props = withDefaults(defineProps<BannerProps>(), {
  isDismissable: false,
  container: 'card',
  elevation: 'none',
  collapsible: true,
  role: undefined,
});

const emit = defineEmits<{
  (event: 'dismiss'): void;
  (event: 'openChange', isOpen: boolean): void;
}>();

const attrs = useAttrs();
const slots = useSlots();
const contentId = useId();

// ---------------------------------------------------------------------------
// 官方查找表
// ---------------------------------------------------------------------------

/** 官方 `defaultIconNames`：每种状态的默认图标。 */
const defaultIconNames: Partial<Record<BannerStatus, 'info' | 'warning' | 'error' | 'success'>> = {
  info: 'info',
  warning: 'warning',
  error: 'error',
  success: 'success',
};

/** 官方 `BannerStatusMap` 的内置键集合（决定是否应用状态样式/前景色）。 */
const KNOWN_STATUSES: ReadonlySet<string> = new Set(['info', 'warning', 'error', 'success']);

registerEnglishFallback(english);
const t = useComponentTranslator();

const defaultIconName = computed(() => defaultIconNames[props.status]);

/** 官方 `hasStatusStyle(status)`：只有内置状态才应用状态底色与状态前景。 */
const hasStatusStyle = computed(() => KNOWN_STATUSES.has(props.status));

// ---------------------------------------------------------------------------
// 关闭状态 + 焦点返还（官方 focusOriginRef）
// ---------------------------------------------------------------------------

const isDismissed = ref(false);
const focusOrigin = ref<HTMLElement | null>(null);

const dismissText = computed(() => t('@astryx.banner.dismiss'));
const dismissTooltip = computed(() => props.dismissLabel ?? dismissText.value);
const dismissName = computed(() => props.dismissLabel ??
  (typeof props.title === 'string'
    ? t('@astryx.banner.dismissTitled', {dismiss: dismissText.value, title: props.title})
    : dismissText.value));

const rootEl = ref<HTMLDivElement | null>(null);
defineExpose({el: rootEl});
useElementRef(() => rootEl.value, () => props.elementRef);

function remembersFocusOrigin(candidate: EventTarget | null): void {
  const root = rootEl.value;
  if (root && isHTMLElement(candidate) && candidate !== root.ownerDocument.body && !root.contains(candidate)) {
    focusOrigin.value = candidate;
  }
}

function handleFocusCapture(event: FocusEvent): void {
  remembersFocusOrigin(event.relatedTarget);
}

function handlePointerDownCapture(): void {
  remembersFocusOrigin(rootEl.value?.ownerDocument.activeElement ?? null);
}

function handleDismiss(): void {
  const origin = focusOrigin.value;
  isDismissed.value = true;
  emit('dismiss');
  // 官方在 React 移除子树之前把焦点还给来源元素；Vue 的渲染是异步的，这里立即归还。
  if (origin?.isConnected) origin.focus();
}

// ---------------------------------------------------------------------------
// 可折叠状态（官方 useCollapsible 的核心语义）
// ---------------------------------------------------------------------------

const collapsibleConfig = computed<CollapsibleConfig>(() =>
  props.collapsible != null && typeof props.collapsible === 'object' ? props.collapsible : {},
);

const isCollapsible = computed(() => props.collapsible !== false);
const internalIsOpen = ref(collapsibleConfig.value.defaultIsOpen ?? false);

const isExpanded = computed(() =>
  collapsibleConfig.value.isOpen !== undefined
    ? collapsibleConfig.value.isOpen
    : internalIsOpen.value,
);

function handleToggleExpand(): void {
  const next = !isExpanded.value;
  if (collapsibleConfig.value.isOpen === undefined) internalIsOpen.value = next;
  collapsibleConfig.value.onOpenChange?.(next);
  emit('openChange', next);
}

function resolveBannerSlot(slot: Parameters<typeof resolveRenderableSlot>[0], value: VNodeChild) {
  return resolveRenderableSlot(slot) ?? (isRenderable(value) ? value : undefined);
}

const BannerContent = defineComponent({
  props: ['value'],
  setup: props => () => props.value as VNodeChild,
});

// Named/default slots are reevaluated by the template on every render.
function resolveContent() {
  const icon = resolveBannerSlot(slots.icon, props.icon);
  const description = resolveBannerSlot(slots.description, props.description);
  const end = resolveBannerSlot(slots['end-content'], props.endContent);
  const children = resolveBannerSlot(slots.default, props.children);
  const hasChildren = children !== undefined;
  return {
    icon,
    description,
    end,
    children,
    hasActions: end !== undefined || props.isDismissable,
    hasToggle: isCollapsible.value && hasChildren,
    showChildren: hasChildren && (!isCollapsible.value || isExpanded.value),
  };
}

const RenderContent = defineComponent({
  setup: (_, {slots}) => () => slots.default?.(resolveContent())[0],
});

const isCard = computed(() => props.container === 'card');

const isUrgentAlert = computed(() => props.role === 'alert');

// ---------------------------------------------------------------------------
// attrs 拆分：alert 时 aria-* 归属消息元素，其余归根元素（官方 alertAriaProps）
// ---------------------------------------------------------------------------

function splitAttrs() {
  const {class: consumerClass, style: consumerStyle, onFocusCapture, onPointerdownCapture,
    onPointerDownCapture, ...rest} = attrs;
  const ariaProps: Record<string, unknown> = {};
  const frameRest: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rest)) {
    if (isUrgentAlert.value && key.startsWith('aria-')) ariaProps[key] = value;
    else frameRest[key] = value;
  }
  return {consumerClass, consumerStyle, onFocusCapture,
    onPointerDownCapture: onPointerdownCapture ?? onPointerDownCapture, ariaProps, frameRest};
}

function frameProps() {
  const {class: themeClass, ...themeData} = themeProps('banner-frame', {
    container: props.container, elevation: props.elevation,
  });
  const {frameRest, consumerClass, consumerStyle, onFocusCapture, onPointerDownCapture} = splitAttrs();
  return {
    ...themeData,
    ...frameRest,
    class: cx(themeClass, isCard.value && props.elevation !== 'none' && 'astryx-banner-frame--elevated-card',
      props.className, consumerClass as ClassInput),
    style: toStyle(props.xstyle, normalizeStyle([consumerStyle]) as CSSProperties),
    role: isUrgentAlert.value ? undefined : props.role,
    onFocusCapture: composeEventHandlers(onFocusCapture as ((event: FocusEvent) => void) | undefined, handleFocusCapture),
    onPointerdownCapture: composeEventHandlers(onPointerDownCapture as ((event: PointerEvent) => void) | undefined, handlePointerDownCapture),
  };
}

const headerThemeProps = computed(() =>
  themeProps('banner', {container: props.container, status: props.status}),
);

/** 头部类：header + 单行居中 + 卡片圆角（standalone / with-content）。 */
const headerClasses = (content: ReturnType<typeof resolveContent>) => [
  'astryx-banner__header',
  content.description === undefined && content.hasActions && 'astryx-banner__header--centered',
  isCard.value &&
    (content.showChildren
      ? 'astryx-banner__header--card-with-content'
      : 'astryx-banner__header--card-standalone'),
];

function messageThemeProps() {
  return {
    ...themeProps('banner-message'),
    ...(isUrgentAlert.value ? {role: 'alert', ...splitAttrs().ariaProps} : {}),
  };
}

const titleThemeProps = computed(() => themeProps('banner-title'));
const titleClasses = computed(() => [
  'astryx-banner__title',
  hasStatusStyle.value && 'astryx-banner__status-foreground',
]);

const descriptionThemeProps = computed(() => themeProps('banner-description'));
const descriptionClasses = computed(() => [
  'astryx-banner__description',
  hasStatusStyle.value && 'astryx-banner__status-foreground',
]);

const iconWrapperThemeProps = computed(() => themeProps('banner-icon', {status: props.status}));

/** 内容区类：content + card 底角圆角。 */
const contentThemeProps = computed(() =>
  themeProps('banner-content', {container: props.container, status: props.status}),
);
const contentClasses = computed(() => [
  'astryx-banner__content',
  isCard.value && 'astryx-banner__content--card',
]);

/** 头部 end 区的 edge-comp 动态负 margin 变量（官方 edgeCompSlot.inset(spacing-2)）。 */
const endAreaStyle = computed<CSSProperties>(() => ({
  '--astryx-banner-edge-start': 'calc(-1 * var(--spacing-2))',
  '--astryx-banner-edge-end': 'calc(-1 * var(--spacing-2))',
}));

/** 状态前景控件变量类（官方 statusControlStyles；内置 Button 继承状态前景色）。 */
const statusControlClass = computed(() =>
  hasStatusStyle.value ? `astryx-banner__status-control--${props.status}` : undefined,
);

const toggleLabel = computed(() =>
  t(isExpanded.value ? '@astryx.banner.collapse' : '@astryx.banner.expand'),
);

/** 内置 Button 的图标（VNode）：chevron（展开时旋转 180°）/ close。 */
const chevronIcon = computed<VNode>(() =>
  h(Icon, {
    icon: 'chevronDown',
    size: 'sm',
    color: 'inherit',
    class: [
      'astryx-banner__chevron',
      isExpanded.value && 'astryx-banner__chevron--expanded',
    ],
  }),
);
const closeIcon = computed<VNode>(() => h(Icon, {icon: 'close', size: 'sm', color: 'inherit'}));
</script>

<style>
@layer astryx-base {
  /* 官方 stylex.create({root, rootElevatedCard, header, ...}) + statusStyles +
     statusControlStyles + elevationStyles —— 逐条照抄。 */

  .astryx-banner-frame {
    display: flex;
    flex-direction: column;
    font-family: inherit;
  }

  /* 卡片容器 + 有海拔时：根圆角让阴影跟随头部/内容区的圆角轮廓。 */
  .astryx-banner-frame--elevated-card {
    border-radius: var(--_banner-radius, var(--radius-container));
  }

  .astryx-banner__header {
    display: flex;
    align-items: flex-start;
    flex-wrap: wrap;
    column-gap: var(--spacing-2);
    row-gap: var(--spacing-3);
    padding-block: var(--spacing-3);
    padding-inline: var(--spacing-4);
  }

  /* 卡片容器圆角：独立时四角，内容可见时只圆上两角。 */
  .astryx-banner__header--card-standalone {
    border-radius: var(--_banner-radius, var(--radius-container));
  }

  .astryx-banner__header--card-with-content {
    border-start-start-radius: var(--_banner-radius, var(--radius-container));
    border-start-end-radius: var(--_banner-radius, var(--radius-container));
    border-end-start-radius: 0;
    border-end-end-radius: 0;
  }

  /* 只有标题（无描述）且有操作时，垂直居中。 */
  .astryx-banner__header--centered {
    align-items: center;
  }

  /* 头部文本列。 */
  .astryx-banner__message {
    display: flex;
    flex-direction: column;
    gap: 0;
    flex: 1;
    min-width: 0;
  }

  /* 有 endContent 时的换行阈值（rem 跟随用户字号）。 */
  .astryx-banner__message--with-end-content {
    flex-basis: 8rem;
  }

  .astryx-banner__title {
    margin: 0;
    font-family: inherit;
    font-size: var(--text-label-size);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-label-leading);
    color: var(--color-text-primary);
    overflow-wrap: anywhere;
    --_astryx-text-overflow-wrap: anywhere;
  }

  .astryx-banner__description {
    margin: 0;
    font-family: inherit;
    font-size: var(--text-supporting-size);
    font-weight: var(--font-weight-normal);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    overflow-wrap: anywhere;
    --_astryx-text-overflow-wrap: anywhere;
  }

  /* 内置状态标题/描述继承头部的 on-muted 前景色。 */
  .astryx-banner__status-foreground {
    color: inherit;
  }

  /* 自定义 icon 的包裹（官方 themeProps('banner-icon') 落点）。 */
  .astryx-banner__icon-wrapper {
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }

  /* 默认 Icon 的 flex-shrink（官方 styles.icon 经 xstyle 落在 Icon 上）。 */
  .astryx-banner__icon {
    flex-shrink: 0;
  }

  /* 头部 end 区：布局行（透明、无主题面），承载操作/开关/关闭按钮。 */
  .astryx-banner__end-area {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--spacing-2);
    flex-shrink: 0;
    color: var(--color-text-primary);
    max-width: 100%;
    margin-inline-start: auto;
    margin-block: calc(-1 * (var(--spacing-3) - var(--spacing-2)));
  }

  /* 官方 edgeCompSlot.inset(spacing-2)：首/末子元素可补偿时收进负 margin。 */
  .astryx-banner__end-area:has(> [data-astryx-edge-comp]:first-child) {
    margin-inline-start: var(--astryx-banner-edge-start);
  }

  .astryx-banner__end-area:has(> [data-astryx-edge-comp]:last-child) {
    margin-inline-end: var(--astryx-banner-edge-end);
  }

  /* 内容区：卡片背景 + 三边边框。 */
  .astryx-banner__content {
    background-color: var(--color-background-card);
    padding-block: var(--spacing-3);
    padding-inline: var(--spacing-4);
    border-inline-start-width: var(--border-width);
    border-inline-end-width: var(--border-width);
    border-bottom-width: var(--border-width);
    border-inline-start-style: solid;
    border-inline-end-style: solid;
    border-bottom-style: solid;
    border-inline-start-color: var(--color-border);
    border-inline-end-color: var(--color-border);
    border-bottom-color: var(--color-border);
  }

  .astryx-banner__content--card {
    border-end-start-radius: var(--_banner-radius, var(--radius-container));
    border-end-end-radius: var(--_banner-radius, var(--radius-container));
  }

  /* 官方 chevron：旋转过渡（reduced-motion 下 0）。 */
  .astryx-banner__chevron {
    transition-property: transform;
    transition-duration: calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0)));
    transition-timing-function: var(--ease-standard);
  }

  .astryx-banner__chevron--expanded {
    transform: rotate(180deg);
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-banner__chevron {
      transition-duration: 0s;
    }
  }

  /* 官方 statusStyles：状态头部底色与前景色（+ forced-colors 轮廓边界）。 */
  .astryx-banner[data-status='info'] {
    background-color: var(--color-info-muted);
    color: var(--color-on-info-muted);
  }

  .astryx-banner[data-status='warning'] {
    background-color: var(--color-warning-muted);
    color: var(--color-on-warning-muted);
  }

  .astryx-banner[data-status='error'] {
    background-color: var(--color-error-muted);
    color: var(--color-on-error-muted);
  }

  .astryx-banner[data-status='success'] {
    background-color: var(--color-success-muted);
    color: var(--color-on-success-muted);
  }

  @media (forced-colors: active) {
    .astryx-banner[data-status='info'],
    .astryx-banner[data-status='warning'],
    .astryx-banner[data-status='error'],
    .astryx-banner[data-status='success'] {
      outline-width: 1px;
      outline-style: solid;
      outline-color: CanvasText;
      outline-offset: -1px;
    }
  }

  /* 官方 statusControlStyles：内置控件（Button）继承状态前景色；
     兄弟 tooltip 气泡保持主题的普通文字色。 */
  .astryx-banner__status-control--info {
    --color-text-primary: var(--color-on-info-muted);
  }

  .astryx-banner__status-control--warning {
    --color-text-primary: var(--color-on-warning-muted);
  }

  .astryx-banner__status-control--error {
    --color-text-primary: var(--color-on-error-muted);
  }

  .astryx-banner__status-control--success {
    --color-text-primary: var(--color-on-success-muted);
  }

  /* 官方 elevationStyles：静止海拔（none 为默认内联横幅）。 */
  .astryx-banner-frame[data-elevation='none'] {
    box-shadow: none;
  }

  .astryx-banner-frame[data-elevation='low'] {
    box-shadow: var(--shadow-low);
  }

  .astryx-banner-frame[data-elevation='med'] {
    box-shadow: var(--shadow-med);
  }

  .astryx-banner-frame[data-elevation='high'] {
    box-shadow: var(--shadow-high);
  }
}
</style>
