<template>
  <div ref="rootEl" v-bind="rootAttrs()" @keydown="onKeyDown" @focusin="onFocus">
    <slot />
    <VisuallyHidden v-if="hasInteractiveItems" :id="hintId">{{ t('@astryx.avatarGroup.keyboardHint') }}</VisuallyHidden>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/AvatarGroup/AvatarGroup.tsx（200 行）

/**
 * @file AvatarGroup.vue
 * @input size / shape / 默认插槽（Avatar 子元素，可选一个 AvatarGroupOverflow）
 * @output 重叠排列的头像组（单 tab 停靠点 + 方向键 roving focus）
 * @position 组容器；通过上下文给子元素提供尺寸/形状/重叠量。
 *
 * 官方来源：`src/AvatarGroup/AvatarGroup.tsx`。关键点：
 * - 重叠由上下文提供，不依赖子元素位置：组根与每个 Avatar/Overflow 都写
 *   `--_avatar-group-overlap`（负 margin），组根再用等量 `padding-inline-start`
 *   把第一个头像推回盒内。
 * - 组根：`role="group"` + `aria-label`（默认 `t('@astryx.avatarGroup.label')` = "Avatars"）
 *   + `data-size`/`data-shape`。
 * - 只有组内存在可交互头像（`[data-avatar-item]`）时才成为单一 Tab 停靠点：
 *   roving tabindex + 方向键移动，并通过 `aria-describedby` 暴露键盘提示
 *   （WAI-ARIA APG roving tabindex）。纯静态头像组不可聚焦、无提示。
 *
 * Vue 映射：`children` → 默认插槽；键盘交互复用共享 `useListFocus`。
 */

import {
  computed,
  normalizeStyle,
  provide,
  ref,
  useAttrs,
  useId,
  watch,
} from 'vue';
import type {CSSProperties} from 'vue';
import {useListFocus} from '../../composables/useListFocus';
import {cx, themeProps, toStyle} from '../../utils';
import {resolveSize, type AvatarShape, type AvatarSize} from '../Avatar';
import {VisuallyHidden} from '../VisuallyHidden';
import {
  registerEnglishFallback,
  useComponentTranslator,
} from '../../i18n';
import english from '../../i18n/generated-english/AvatarGroup/AvatarGroup.generated';
import {
  AvatarGroupContext,
  type AvatarGroupContextValue,
} from './AvatarGroupContext';
import type {AvatarGroupProps} from './AvatarGroup.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxAvatarGroup', inheritAttrs: false});

const props = withDefaults(defineProps<AvatarGroupProps>(), {
  size: 'md',
  shape: 'circle',
});

/** 官方 OVERLAP_RATIO = 0.25。 */
const OVERLAP_RATIO = 0.25;

const attrs = useAttrs();
const t = useComponentTranslator();

const size = computed<AvatarSize>(() => props.size);
const shape = computed<AvatarShape>(() => props.shape);
const numericSize = computed(() => resolveSize(size.value));
const overlap = computed(() => Math.round(numericSize.value * OVERLAP_RATIO));

const contextValue = computed<AvatarGroupContextValue>(() => ({
  size: size.value,
  shape: shape.value,
  overlap: overlap.value,
  numericSize: numericSize.value,
}));
provide(AvatarGroupContext, contextValue);

// ---------------------------------------------------------------------------
// 可交互子元素探测 + roving tabindex（官方 useListFocus + useIsomorphicLayoutEffect）
// ---------------------------------------------------------------------------
const ITEM_SELECTOR = '[data-avatar-item]';
const hasInteractiveItems = ref(false);

const {listRef: rootEl, handleKeyDown, handleFocus} = useListFocus<HTMLDivElement>({
  itemSelector: ITEM_SELECTOR,
  orientation: 'horizontal',
  hasRovingTabIndex: true,
});
watch(rootEl, (element, _, cleanup) => {
  const measure = () => {
    hasInteractiveItems.value = element?.querySelector(ITEM_SELECTOR) != null;
  };
  measure();
  const Observer = element?.ownerDocument.defaultView?.MutationObserver;
  if (!element || !Observer) return;
  const observer = new Observer(measure);
  observer.observe(element, {childList: true, subtree: true, attributes: true, attributeFilter: ['data-avatar-item']});
  cleanup(() => observer.disconnect());
}, {flush: 'post'});

function onKeyDown(event: KeyboardEvent): void {
  const caller = (attrs.onKeydown ?? attrs.onKeyDown) as ((event: KeyboardEvent) => void) | undefined;
  caller?.(event);
  if (!event.defaultPrevented) handleKeyDown(event);
}

function onFocus(event: FocusEvent): void {
  (attrs.onFocus as ((event: FocusEvent) => void) | undefined)?.(event);
  if (!event.defaultPrevented) handleFocus(event);
}

// ---------------------------------------------------------------------------
// ARIA / 根元素 attrs
// ---------------------------------------------------------------------------
const hintId = `astryx-avatar-group-hint-${useId()}`;

/** 官方 `ariaLabelFromProps ?? t('@astryx.avatarGroup.label')`。 */
const ariaLabel = computed<string>(
  () =>
    (attrs['aria-label'] as string | undefined) ??
    t('@astryx.avatarGroup.label'),
);

const describedBy = computed<string | undefined>(() => {
  const consumerDescribedBy = attrs['aria-describedby'] as string | undefined;
  const hint = hasInteractiveItems.value ? hintId : undefined;
  return [consumerDescribedBy, hint].filter(Boolean).join(' ') || undefined;
});

const theme = computed(() =>
  themeProps('avatar-group', {size: size.value, shape: shape.value}),
);

function rootAttrs() {
  const {class: consumerClass, style: consumerStyle, onKeyDown: _key, onKeydown: _lowerKey, onFocus: _focus, ...rest} = attrs;
  const {class: themeClass, ...themeData} = theme.value;
  // 官方顺序：`{...props}` → role/aria-label/aria-describedby/data-testid →
  // mergeProps(themeProps, stylex(...), className, style)。
  const out: Record<string, unknown> = {...rest, ...themeData, role: 'group'};
  out['aria-label'] = ariaLabel.value;
  out['aria-describedby'] = describedBy.value;
  // Vue camelizes the declared prop when resolving the component's inputs.
  out['data-testid'] = (props as typeof props & {dataTestid?: string}).dataTestid;
  out.class = cx(themeClass, props.className, consumerClass);
  const overlapVars = {
    '--astryx-avatar-group-overlap': `${-overlap.value}px`,
  } as CSSProperties;
  const mergedStyle = toStyle(
    overlapVars,
    props.xstyle,
    normalizeStyle(consumerStyle) as CSSProperties | undefined,
  );
  if (mergedStyle) out.style = mergedStyle;
  return out;
}

/** 官方 `ref` 转发到根元素；Vue 版暴露为 `el`。 */
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 AvatarGroup.tsx styles.root + dynamicStyles.overlap。
     重叠变量是组的公开主题变量（`--_avatar-group-overlap`）：组根、每个 Avatar
     与 Overflow 指示器都各自写内联 `--astryx-avatar-group-overlap`，再在类规则里
     映射成局部变量，这样即使头像被 HoverCard/Tooltip 包裹也保持重叠。 */
  .astryx-avatar-group {
    display: inline-flex;
    align-items: center;
    padding-inline-start: calc(-1 * var(--_avatar-group-overlap));
    --_avatar-group-overlap: var(--astryx-avatar-group-overlap);
  }

  /* 官方 `':empty': 0`：空组不保留起始内边距。 */
  .astryx-avatar-group:empty {
    padding-inline-start: 0;
  }
}
</style>
