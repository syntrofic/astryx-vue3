<template>
  <Card
    ref="cardRef"
    v-bind="clickableAttrs"
    :variant="props.variant"
    :elevation="props.elevation"
    :padding="props.padding"
    :width="props.width"
    :height="props.height"
    :max-width="props.maxWidth"
    :xstyle="props.xstyle">
    <template v-if="isLink">
      <a
        v-if="props.isDisabled"
        :ref="setInteractiveRef" data-astryx-focus-owner=""
        role="link"
        :aria-label="props.label"
        aria-disabled="true"
        tabindex="0"
        class="astryx-clickable-card__sr-only"
        @click="disabledClick"
        @keydown="disabledKeydown" />
      <component
        :is="linkComponent"
        v-else
        :ref="setInteractiveRef" data-astryx-focus-owner=""
        :href="props.href"
        :target="props.target"
        :aria-label="props.label"
        tabindex="0"
        class="astryx-clickable-card__sr-only" />
    </template>
    <button
      v-else
      :ref="setInteractiveRef" data-astryx-focus-owner=""
      type="button"
      :aria-label="props.label"
      :aria-disabled="props.isDisabled || undefined"
      class="astryx-clickable-card__sr-only"
      @click="hiddenButtonClick"
      @keydown="hiddenButtonKeydown" />
    <slot />
  </Card>
</template>

<script setup lang="ts">
import {computed, useTemplateRef} from 'vue';
import type {ComponentPublicInstance} from 'vue';
import {cx, themeProps} from '../../utils';
import {pressableProps, usePressFeedback} from '../../composables';
import {Card} from '../Card';
import {useLinkComponent} from '../Link';
import type {ClickableCardProps} from './ClickableCard.types';
import {
  chainEventHandlers,
  disabledInteractionProps,
  useClickableContainer,
} from './clickableContainer';

/**
 * ClickableCard — 整卡作为单个导航/动作目标的交互卡片。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/ClickableCard/ClickableCard.tsx`（503 行）。
 *
 * DOM 契约（与官方逐字符一致）：
 * ```html
 * <div class="astryx-card … astryx-clickable-card" data-variant="default"
 *      data-elevation="none" data-astryx-pressable="">
 *   <button type="button" aria-label="…" class="…sr-only…"></button>  <!-- 或隐藏 <a> -->
 *   <slot />
 * </div>
 * ```
 * - 视觉全部复用 Card（radius/padding/variant/elevation/container 变量）；
 * - 卡片表面**没有** role / tabIndex：可访问角色、名称与焦点环由内部
 *   视觉隐藏的 `<button>`（无 href）或 `<a>`（有 href）承担；
 * - 禁用时：保留 tab 停点 + `aria-disabled="true"`，激活被阻止，链接卡片不渲染目的地，
 *   且不再展开 pressable 标记。
 * - 官方 `useClickableContainer` 的嵌套交互元素规则见 `clickableContainer.ts`
 *   （TEMP-PENDING 组件内副本）。
 */
defineOptions({name: 'ClickableCard', inheritAttrs: true});

const props = withDefaults(defineProps<ClickableCardProps>(), {
  target: undefined,
  href: undefined,
  isDisabled: false,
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
});

const pressable = usePressFeedback();
const cardRef = useTemplateRef<{el: HTMLElement | null}>('cardRef');
const linkComponent = useLinkComponent();

/** 根元素（Card 的根 div；Card 通过 defineExpose 暴露 `el`）。 */
function containerEl(): HTMLElement | null {
  return cardRef.value?.el ?? null;
}

/** 容器内主交互元素（隐藏按钮/链接）。 */
let interactiveEl: HTMLElement | null = null;
/** 官方：焦点因 disabled 翻转而丢失时，把焦点还给替换后的新交互元素。 */
let restoreFocus = false;
let detachedDisabled: boolean | null = null;

function resolveElement(
  node: Element | ComponentPublicInstance | null,
): HTMLElement | null {
  if (node == null) return null;
  if (typeof Element !== 'undefined' && node instanceof Element) {
    return node as HTMLElement;
  }
  const el = (node as ComponentPublicInstance).$el;
  return typeof Element !== 'undefined' && el instanceof Element
    ? (el as HTMLElement)
    : null;
}

/**
 * 模板 ref 回调：官方 `setInteractiveRef` 的等价物。链接卡片在 isDisabled
 * 翻转时会替换隐藏元素（router 组件 ↔ 原生 anchor），只有这次替换会把焦点拿回。
 */
function setInteractiveRef(
  node: Element | ComponentPublicInstance | null,
): void {
  const el = resolveElement(node);
  if (el == null) {
    const previous = interactiveEl;
    if (
      previous != null &&
      typeof document !== 'undefined' &&
      previous === document.activeElement
    ) {
      restoreFocus = true;
    }
    detachedDisabled = props.isDisabled;
    interactiveEl = null;
    return;
  }
  interactiveEl = el;
  if (typeof document !== 'undefined') {
    const isFlip =
      detachedDisabled != null && detachedDisabled !== props.isDisabled;
    const active = document.activeElement;
    const hasFallen = active == null || active === document.body;
    if (restoreFocus && isFlip && hasFallen) {
      el.focus({preventScroll: true});
    }
  }
  restoreFocus = false;
  detachedDisabled = null;
}

const isLink = computed(() => props.href != null);

const containerInteraction = useClickableContainer({
  getContainer: containerEl,
  getInteractive: () => interactiveEl,
  getOnClick: () => props.onClick,
  getHref: () => props.href,
  getTarget: () => props.target,
  getDisabled: () => props.isDisabled,
});

/** 官方 `chainEventHandlers(onPointerDown, onPointerDownProp)`。 */
const rootPointerDown = chainEventHandlers<PointerEvent>(
  containerInteraction.onPointerDown,
  event => props.onPointerDown?.(event),
);

/** 官方 `onMouseUpProp ? e => {onMouseUp(e); onMouseUpProp(e)} : onMouseUp`。 */
function rootMouseUp(event: MouseEvent): void {
  containerInteraction.onMouseUp(event);
  props.onMouseUp?.(event);
}

const disabledInteraction = disabledInteractionProps();
const disabledClick = disabledInteraction.onClick;
const disabledKeydown = disabledInteraction.onKeyDown;

/** 隐藏 `<button>`：启用时直接调用调用方 onClick（官方同款）。 */
const hiddenButtonClick = computed(() =>
  props.isDisabled ? disabledInteraction.onClick : props.onClick,
);
const hiddenButtonKeydown = computed(() =>
  props.isDisabled ? disabledInteraction.onKeyDown : undefined,
);

/**
 * 根元素 attrs：Card 的 attrs 透传会把它们合并到同一个根 div 上。
 * - `themeProps('clickable-card', {variant})` 再追加一个稳定类 + data-variant；
 * - 交互修饰类：bordered（default 变体）/ borderless（其余变体）/ disabled；
 * - 启用时展开 `pressableProps`（`data-astryx-pressable=""`）与容器事件处理器；
 *   禁用时根元素不挂 onClick/onMouseUp，仅透传调用方 onPointerDown（官方同款）。
 */
const clickableAttrs = computed(() => {
  const theme = themeProps('clickable-card', {variant: props.variant});
  const modifiers: (string | false)[] = [
    props.variant === 'default'
      ? 'astryx-clickable-card--bordered'
      : 'astryx-clickable-card--borderless',
    props.isDisabled && 'astryx-clickable-card--disabled',
  ];
  const attrs: Record<string, unknown> = {
    ...theme,
    class: cx(theme.class, modifiers, props.className),
  };
  if (props.isDisabled) {
    if (props.onPointerDown) attrs.onPointerdown = props.onPointerDown;
    return attrs;
  }
  Object.assign(attrs, pressable, {
    // Vue 原生事件监听键：编译期 `@mouseup` → `onMouseup`（多词事件必须小写）。
    onClick: containerInteraction.onClick,
    onMouseup: rootMouseUp,
    onPointerdown: rootPointerDown,
  });
  return attrs;
});

/** 官方 `ref` 转发到根元素；Vue 版暴露为 `el`。 */
defineExpose({el: computed(() => containerEl())});
</script>

<style>
@layer astryx-base {
  /*
   * 官方 stylex.create({interactive, overlay, borderless, bordered,
   * borderedHoverOnPointer, disabled, srOnly}) + focusOutlineProps.focusWithin()
   * + interactionOverlayStyles.pressedAlpha。视觉其余部分复用 .astryx-card。
   */
  .astryx-clickable-card {
    position: relative;
    cursor: pointer;
    text-decoration: none;
    color: inherit;
    /* focusOutlineStyles.focusWithin（官方共享 focus ring 工具） */
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }

  /* cursor 的禁用分支（根 div 不会匹配 :disabled/[aria-disabled]；保留官方选择器）。 */
  .astryx-clickable-card:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* focusOutlineStyles.focusWithin：任意后代获得 :focus-visible 时在根上画环。 */
  .astryx-clickable-card:has(:focus-visible) {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* ---- overlay：hover/按压叠加层的颜色（写在根元素上）---- */
  .astryx-clickable-card {
    --_nested-press-paint: initial;
    --_nested-press-rest: transparent;
    --_press-overlay: transparent;
  }

  .astryx-clickable-card:where(:not(:disabled, [aria-disabled='true'])):active {
    --_press-overlay: var(--_nested-press-paint, var(--color-overlay-pressed));
  }

  @media (pointer: coarse) {
    .astryx-clickable-card:where(
        :not(:disabled, [aria-disabled='true'])
      ):active {
      --_press-overlay: transparent;
    }
  }

  @media (hover: hover) {
    .astryx-clickable-card:where(
        :not(:disabled, [aria-disabled='true'])
      ):hover:where(:not(:disabled, [aria-disabled='true'])) {
      --_nested-press-rest: var(--color-overlay-hover);
      --_press-overlay: var(--color-overlay-hover);
    }

    .astryx-clickable-card:where(
        :not(:disabled, [aria-disabled='true'])
      ):active {
      --_press-overlay: var(--_nested-press-paint, var(--color-overlay-pressed));
    }
  }

  /* 覆盖层本身：::after 画 hover/鼠标按压的颜色，触摸按压画 --_press-paint-image。 */
  .astryx-clickable-card::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    transition-property: background-color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    background-color: var(--_press-overlay);
  }

  @media (prefers-reduced-motion: reduce) and (not (pointer: coarse)) {
    .astryx-clickable-card::after {
      transition-duration: 0s;
    }
  }

  @media (prefers-reduced-motion: reduce) and (pointer: coarse) {
    .astryx-clickable-card::after {
      transition-property: opacity;
      transition-duration: min(var(--duration-exit), 200ms);
      transition-timing-function: var(--ease-exit);
    }
  }

  /* 按压控制器绘制期间：颜色让位给渐变图，且不做过渡（首帧立即出现）。 */
  .astryx-clickable-card[data-astryx-press='on']::after,
  .astryx-clickable-card[data-astryx-press='fading']::after {
    transition-property: none;
    background-color: transparent;
    background-image: var(--_press-paint-image);
  }

  /* 非 default 变体：去掉 Card 透明 1px 边框会让覆盖层贴齐盒子边缘。 */
  .astryx-clickable-card.astryx-clickable-card--borderless {
    border-width: 0;
  }

  /* default 变体：边框画在内边距内部；hover 时边框加深。 */
  .astryx-card.astryx-clickable-card--bordered {
    border-color: var(--color-border);
    /* prettier-ignore */
    padding-inline-start: calc(var(--container-padding-inline-start) - var(--border-width));
    /* prettier-ignore */
    padding-inline-end: calc(var(--container-padding-inline-end) - var(--border-width));
    /* prettier-ignore */
    padding-top: calc(var(--container-padding-block-start) - var(--border-width));
    /* prettier-ignore */
    padding-bottom: calc(var(--container-padding-block-end) - var(--border-width));
    transition-property: border-color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  @media (prefers-reduced-motion: reduce) and (not (pointer: coarse)) {
    .astryx-card.astryx-clickable-card--bordered {
      transition-duration: 0s;
    }
  }

  @media (prefers-reduced-motion: reduce) and (pointer: coarse) {
    .astryx-card.astryx-clickable-card--bordered {
      transition-property: opacity;
      transition-duration: min(var(--duration-exit), 200ms);
      transition-timing-function: var(--ease-exit);
    }
  }

  @media (hover: hover) {
    .astryx-card.astryx-clickable-card--bordered:hover:where(
        :not(:disabled, [aria-disabled='true'])
      ) {
      border-color: var(--color-border-emphasized);
    }
  }

  /* 禁用：降低不透明度并去掉手型光标。 */
  .astryx-card.astryx-clickable-card.astryx-clickable-card--disabled {
    cursor: default;
    opacity: 0.5;
  }

  /* 视觉隐藏的主交互元素（srOnly）。 */
  .astryx-clickable-card__sr-only {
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
}
</style>
