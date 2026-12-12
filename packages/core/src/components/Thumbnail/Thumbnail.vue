<template>
  <RootWrapper :with-tooltip="hasLabel" :content="label">
    <div ref="rootEl" v-bind="rootProps" :data-testid="getDataTestId(props)">
      <div
        v-bind="isInteractive ? pressable : {}"
        :class="[imageContainerClasses, containerRevealProps.class]"
        :style="containerRevealProps.style">
        <button
          v-if="hasOpen"
          type="button"
          class="astryx-thumbnail__open"
          :aria-label="openLabel"
          :aria-disabled="isInteractive ? undefined : 'true'"
          @click="handleOpenClick"
          @keydown="handleOpenKeydown">
          <Media />
        </button>
        <Media v-else />

        <div v-if="showImage" class="astryx-thumbnail__inset-border" />

        <div v-if="showUploadOverlay" ref="uploadOverlayEl" class="astryx-thumbnail__upload-overlay">
          <Spinner size="sm" shade="onMedia" aria-hidden="true" />
        </div>

        <div
          v-if="hasRemove"
          :class="[
            'astryx-thumbnail__remove-slot',
            isHoverReveal && 'astryx-thumbnail__remove-slot--reveal',
            contentRevealProps.class,
          ]"
          :style="contentRevealProps.style">
          <Button
            variant="secondary"
            size="sm"
            :label="removeLabel"
            :icon="closeIcon"
            :is-icon-only="true"
            :aria-disabled="isDisabled ? 'true' : undefined"
            class="astryx-thumbnail__remove-button"
            :xstyle="removeButtonStyle"
            @click="handleRemoveClick"
            @keydown="handleRemoveKeydown" />
        </div>
      </div>
    </div>
  </RootWrapper>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Thumbnail/Thumbnail.tsx（579 行）+ index.ts

/**
 * @file Thumbnail.vue
 * @input props：src / alt / label / onRemove / onClick / isLoading / isDisabled /
 *   showRemoveOn / xstyle，以及其余 attrs
 * @output 方形预览卡片：根 `.astryx-thumbnail`（role="group" + aria-label）、
 *   1:1 图片容器、骨架屏/加载遮罩/错误占位、覆盖式删除按钮、可选 Tooltip
 * @position 核心实现
 *
 * 关键契约（官方逐条核对）：
 * - 加载中且无 src → Skeleton；有 src → 图片 + 上传遮罩（Spinner sm/onMedia）；
 * - 图片失败（error 事件）→ 占位图；无 src → 占位图；
 * - 无 `alt` 时图片显式装饰性（alt="" + role="presentation" + aria-hidden）；
 * - `label` 存在时整个缩略图包在 Tooltip 里，并参与可访问名（`label — alt`）；
 * - 删除按钮走真实 Button（secondary/sm/icon-only），点击 stopPropagation，禁用时压住激活键；
 * - 触摸按压层复用 `usePressFeedback`（data-astryx-press 属性）。
 * - 删除操作按共享的布局保持式显隐处理，上传开始由共享忙碌播报处理。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {computed, defineComponent, h, ref, useAttrs, useTemplateRef} from 'vue';
import type {CSSProperties, VNode} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import type {ClassInput} from '../../utils';
import {useBusyAnnouncement, useContainerReveal, useDevWarning, usePressFeedback} from '../../composables';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Thumbnail/Thumbnail.generated';
import {Button} from '../Button';
import {Icon} from '../Icon';
import {Skeleton} from '../Skeleton';
import {Spinner} from '../Spinner';
import {Tooltip} from '../Tooltip';
import type {ThumbnailProps} from './Thumbnail.types';

defineOptions({name: 'Thumbnail', inheritAttrs: false});
registerEnglishFallback(english);

const props = withDefaults(defineProps<ThumbnailProps>(), {
  isLoading: false,
  isDisabled: false,
  showRemoveOn: 'hover',
});

const attrs = useAttrs();
const t = useComponentTranslator();
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
const uploadOverlayEl = useTemplateRef<HTMLDivElement>('uploadOverlayEl');
defineExpose({el: rootEl});

const erroredSrc = ref<string | undefined>(undefined);

/** 官方 `label != null`：整个缩略图包进 Tooltip。 */
const hasLabel = computed(() => props.label != null);

const hasSrc = computed(() => props.src != null);
const hasError = computed(() => hasSrc.value && erroredSrc.value === props.src);
const showSkeleton = computed(() => props.isLoading && !hasSrc.value);
const showImage = computed(
  () => hasSrc.value && !showSkeleton.value && !hasError.value,
);
const showUploadOverlay = computed(() => props.isLoading && hasSrc.value);
useBusyAnnouncement(() => showUploadOverlay.value, () => t('@astryx.spinner.loading'), uploadOverlayEl);
const showPlaceholder = computed(
  () => (!props.isLoading && !hasSrc.value) || hasError.value,
);

const isInteractive = computed(
  () => props.onClick != null && !props.isDisabled && !props.isLoading,
);
const hasOpen = computed(() => props.onClick != null);
const hasRemove = computed(() => props.onRemove != null);
const isHoverReveal = computed(() => hasRemove.value && props.showRemoveOn === 'hover');
const {getContainerProps, getContentRevealProps} = useContainerReveal(
  () => ({isEnabled: isHoverReveal.value}),
);
const containerRevealProps = computed(() => getContainerProps());
const contentRevealProps = computed(() => getContentRevealProps({isLayoutPreserved: true}));
const isImageDecorative = computed(() => !props.alt);

/** 官方 accessibleName：`label — alt` / label / alt / 通用名。 */
const accessibleName = computed(() => {
  const {label, alt} = props;
  if (label && alt) return `${label} — ${alt}`;
  return label ?? alt ?? t('@astryx.thumbnail.fallbackName');
});

const openLabel = computed(() => t('@astryx.thumbnail.open', {accessibleName: accessibleName.value}));
const removeLabel = computed(() => t('@astryx.thumbnail.remove', {accessibleName: accessibleName.value}));

// ---------------------------------------------------------------------------
// 开发期警告（官方 useDevWarning）：src 无 alt/label 时图片被隐藏且回落到通用名
// ---------------------------------------------------------------------------

const hasNameSource = computed(
  () =>
    props.alt != null ||
    props.label != null ||
    attrs['aria-label'] != null ||
    attrs['aria-labelledby'] != null,
);

useDevWarning(
  'Thumbnail',
  '`src` is set without `alt` or `label`. The image is treated as decorative and hidden from assistive technology, and the thumbnail falls back to a generic "Thumbnail" name. Pass `alt` to describe the image content, or `label` (file name) to name the thumbnail.',
  computed(() => hasSrc.value && !hasNameSource.value),
);

// ---------------------------------------------------------------------------
// 按压缩放（官方 usePressFeedback）
// ---------------------------------------------------------------------------

/** 触摸按压模型：只写 `data-astryx-pressable` 标记，控制器在 document 层共享。 */
const pressable = usePressFeedback();

// ---------------------------------------------------------------------------
// 事件
// ---------------------------------------------------------------------------

function suppressActivationKeys(event: KeyboardEvent): void {
  if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
}

function stopInertPress(event: MouseEvent): void {
  event.preventDefault();
  event.stopPropagation();
}

function handleOpenClick(event: MouseEvent): void {
  if (isInteractive.value) props.onClick?.(event);
  else stopInertPress(event);
}

function handleOpenKeydown(event: KeyboardEvent): void {
  if (!isInteractive.value) suppressActivationKeys(event);
}

function handleRemoveClick(event: MouseEvent): void {
  event.stopPropagation();
  if (!props.isDisabled) props.onRemove?.(event);
}

function handleRemoveKeydown(event: KeyboardEvent): void {
  if (props.isDisabled) suppressActivationKeys(event);
}

function handleImageError(): void {
  erroredSrc.value = props.src;
}

// ---------------------------------------------------------------------------
// 调用方 style 归一化（字符串/对象）
// ---------------------------------------------------------------------------

function normalizeConsumerStyle(value: unknown): CSSProperties | undefined {
  if (value == null) return undefined;
  if (typeof value !== 'string') return value as CSSProperties;
  const parsed: Record<string, string> = {};
  for (const segment of value.split(';')) {
    const colon = segment.indexOf(':');
    if (colon <= 0) continue;
    const prop = segment
      .slice(0, colon)
      .trim()
      .replace(/-([a-z])/g, (_, char: string) => char.toUpperCase());
    const declaration = segment.slice(colon + 1).trim();
    if (prop && declaration) parsed[prop] = declaration;
  }
  return parsed as CSSProperties;
}

// ---------------------------------------------------------------------------
// 主题属性 / 类 / 内联样式
// ---------------------------------------------------------------------------

const rootProps = computed<Record<string, unknown>>(() => {
  const {class: themeClass, ...themeData} = themeProps('thumbnail');
  const {class: consumerClass, style: consumerStyle, ...rest} = attrs;
  const style = toStyle(props.xstyle, normalizeConsumerStyle(consumerStyle));
  return {
    role: 'group',
    'aria-label': accessibleName.value,
    ...themeData,
    ...rest,
    class: cx(
      themeClass,
      props.isDisabled && 'astryx-thumbnail--disabled',
      props.className,
      consumerClass as ClassInput,
    ),
    ...(style !== undefined ? {style} : {}),
  };
});

const imageContainerClasses = computed(() => [
  'astryx-thumbnail__image-container',
  isInteractive.value && 'astryx-thumbnail__image-container--interactive',
  isInteractive.value && 'astryx-thumbnail__image-container--overlay',
]);

/** 删除按钮的布局覆写（官方 removeButtonOverrides 的可内联部分）。 */
const removeButtonStyle: CSSProperties = {
  '--_button-radius': 'calc(var(--radius-element) - var(--spacing-1))',
  position: 'relative',
  height: '20px',
  minWidth: '20px',
  backgroundColor: 'var(--color-overlay)',
  color: 'var(--color-on-dark)',
} as CSSProperties;

const closeIcon = computed<VNode>(() =>
  h(Icon, {icon: 'close', size: 'xsm', color: 'inherit'}),
);

// ---------------------------------------------------------------------------
// 图片内容（图片 / 骨架 / 占位）——两个分支（可交互 button / 普通容器）共用
// ---------------------------------------------------------------------------

/** 官方 ImagePlaceholder：24×24 图片剪影 SVG。 */
function renderPlaceholderSvg(): VNode {
  return h(
    'svg',
    {
      width: 24,
      height: 24,
      viewBox: '0 0 24 24',
      fill: 'currentColor',
      'aria-hidden': 'true',
    },
    [
      h('path', {
        d: 'M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2M8.5 13.5l2.5 3 3.5-4.5 4.5 6H5l3.5-5.5z',
      }),
    ],
  );
}

const Media = defineComponent({
  name: 'ThumbnailMedia',
  setup() {
    return (): VNode[] => {
      const children: VNode[] = [];
      if (showImage.value) {
        children.push(
          h('img', {
            src: props.src,
            alt: props.alt ?? '',
            role: isImageDecorative.value ? 'presentation' : undefined,
            'aria-hidden': isImageDecorative.value || undefined,
            class: 'astryx-thumbnail__image',
            onError: handleImageError,
          }),
        );
      }
      if (showSkeleton.value) {
        children.push(h(Skeleton, {radius: 2}));
      }
      if (showPlaceholder.value) {
        children.push(
          h('div', {class: 'astryx-thumbnail__placeholder'}, [renderPlaceholderSvg()]),
        );
      }
      return children;
    };
  },
});

/**
 * 可选 Tooltip 包裹：官方 `label != null` 时把整个缩略图放进 Tooltip（元素 children 路径）。
 * Vue 没有「条件透传包裹」的模板原语，这里用一个 0-DOM 的包装组件表达。
 */
const RootWrapper = defineComponent({
  name: 'ThumbnailRootWrapper',
  props: {
    withTooltip: {type: Boolean, default: false},
    content: {type: String, default: undefined},
  },
  setup(wrapperProps, {slots: wrapperSlots}) {
    return () => {
      const children = wrapperSlots.default?.() ?? [];
      const single = Array.isArray(children) ? children[0] : children;
      return wrapperProps.withTooltip
        ? h(Tooltip, {content: wrapperProps.content}, {default: () => single})
        : single;
    };
  },
});
</script>

<style>
@layer astryx-base {
  /* 官方 stylex.create({root, imageContainer, image, insetBorder, placeholder,
     interactive, overlay, interactiveButton, removeSlot, removeButtonOverrides,
     disabled, uploadOverlay}) —— 逐条照抄。 */

  .astryx-thumbnail {
    position: relative;
    display: inline-flex;
    flex-direction: column;
    width: 64px;
    flex-shrink: 0;
    isolation: isolate;
  }

  /* 1:1 图片容器（图片/骨架/占位/遮罩/删除按钮共享）。 */
  .astryx-thumbnail__image-container {
    position: relative;
    width: 100%;
    aspect-ratio: 1;
    border-radius: var(--radius-element);
    overflow: hidden;
    background-color: var(--color-neutral);
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }

  /* 官方 focusOutlineProps.focusWithin：容器内出现键盘焦点时画共享焦点环。 */
  .astryx-thumbnail__image-container:has(:focus-visible) {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  .astryx-thumbnail__image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  /* 官方 insetBorder：图片内侧 1px 边框（不参与点击）。 */
  .astryx-thumbnail__inset-border {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: inset 0 0 0 1px var(--color-border);
    pointer-events: none;
  }

  .astryx-thumbnail__placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    color: var(--color-icon-secondary);
  }

  /* 官方 interactive：可交互容器的指针形状（禁用时回到 default）。 */
  .astryx-thumbnail__image-container--interactive {
    cursor: pointer;
  }

  .astryx-thumbnail__image-container--interactive:where(
      :disabled,
      [aria-disabled='true']
    ) {
    cursor: default;
  }

  /* 官方 overlay：透明 ::after 层在 hover/press 时染色（hover 只在 hover-capable 设备）。 */
  .astryx-thumbnail__image-container--overlay {
    --_press-overlay: transparent;
  }

  .astryx-thumbnail__image-container--overlay:active {
    --_press-overlay: var(--color-overlay-pressed);
  }

  @media (pointer: coarse) {
    .astryx-thumbnail__image-container--overlay:active {
      --_press-overlay: transparent;
    }
  }

  @media (hover: hover) {
    .astryx-thumbnail__image-container--overlay:hover:where(
        :not(:disabled, [aria-disabled='true'])
      ) {
      --_press-overlay: var(--color-overlay-hover);
    }

    .astryx-thumbnail__image-container--overlay:active {
      --_press-overlay: var(--color-overlay-pressed);
    }
  }

  .astryx-thumbnail__image-container--overlay::after {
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

  /* 官方 overlay：按压控制器绘制期间让位给按压图像（不双重绘制）。 */
  .astryx-thumbnail__image-container--overlay[data-astryx-press='on']::after,
  .astryx-thumbnail__image-container--overlay[data-astryx-press='fading']::after {
    transition-property: none;
    background-color: transparent;
    background-image: var(--_press-paint-image);
  }

  /* 官方 overlay：reduced-motion 下颜色立即变化；触摸屏只允许 opacity 淡出。 */
  @media (prefers-reduced-motion: reduce) and (not (pointer: coarse)) {
    .astryx-thumbnail__image-container--overlay::after {
      transition-duration: 0s;
    }
  }

  @media (prefers-reduced-motion: reduce) and (pointer: coarse) {
    .astryx-thumbnail__image-container--overlay::after {
      transition-property: opacity;
      transition-duration: min(var(--duration-exit), 200ms);
      transition-timing-function: var(--ease-exit);
    }
  }

  /* 官方 interactiveButton：打开按钮铺满图片容器（焦点环由容器绘制）。 */
  .astryx-thumbnail__open {
    cursor: pointer;
    display: block;
    width: 100%;
    height: 100%;
    border-radius: var(--radius-element);
    overflow: hidden;
    outline-width: 0;
    outline-style: none;
  }

  .astryx-thumbnail__open:where(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* 官方 removeSlot：右上角绝对定位。 */
  .astryx-thumbnail__remove-slot {
    position: absolute;
    top: var(--spacing-1);
    inset-inline-end: var(--spacing-1);
    z-index: 1;
    line-height: 0;
  }

  /* 官方 removeButtonOverrides：固定 --color-overlay 刮层 + --color-on-dark 图标。 */
  .astryx-thumbnail__remove-button {
    --_button-radius: calc(var(--radius-element) - var(--spacing-1));
    --_thumbnail-hit-inset: 0px;
    position: relative;
    height: 20px;
    min-width: 20px;
    background-color: var(--color-overlay);
    color: var(--color-on-dark);
  }

  @media (pointer: coarse) {
    .astryx-thumbnail__remove-button {
      --_thumbnail-hit-inset: -2px;
    }
  }

  /* 官方 removeButtonOverrides['::after']：粗指针下扩大命中区。 */
  .astryx-thumbnail__remove-button::after {
    content: '';
    position: absolute;
    inset: var(--_thumbnail-hit-inset);
  }

  /* 官方 disabled：整体变淡且不响应指针。 */
  .astryx-thumbnail--disabled {
    opacity: 0.5;
    pointer-events: none;
  }

  /* 官方 uploadOverlay：加载中遮罩 + onMedia Spinner。 */
  .astryx-thumbnail__upload-overlay {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: var(--color-overlay);
    border-radius: inherit;
    z-index: 1;
    line-height: 0;
  }
}
</style>
