<template>
  <div
    v-bind="themeProps"
    class="astryx-overlay-scrim"
    :class="scrimClass"
    :inert="inert">
    <MediaTheme v-if="themeMode !== null" :mode="themeMode">
      <slot />
    </MediaTheme>
    <slot v-else />
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Overlay/OverlayScrim.tsx

/**
 * @file OverlayScrim.vue
 * @input scrim / position / align / showOn / isOpen
 * @output 遮罩 div：背景、MediaTheme 反色上下文、可见性过渡
 * @position Overlay 内部渲染原语（官方不直接导出）；被 Overlay.vue 与 useOverlay 使用。
 *
 * 可见性样式映射（官方 stylex 条件类）：
 * - 受控（isOpen 定义）：visible/hidden + 条带方向（bottom/top）
 * - CSS 驱动（showOn）：always / hover / focus；hover 与 hover-or-focus 等价
 * 祖先选择器由 Overlay 根元素的稳定类 `.astryx-overlay` 承担（官方 marker 类）。
 */

import {computed} from 'vue';
import {MediaTheme} from '../../theme';
import {themeProps as buildThemeProps} from '../../utils';
import type {
  OverlayAlign,
  OverlayPosition,
  OverlayScrimMode,
  OverlayShowOn,
} from './Overlay.types';

defineOptions({name: 'AstryxOverlayScrim'});

const props = withDefaults(
  defineProps<{
    scrim: OverlayScrimMode;
    position: OverlayPosition;
    align: OverlayAlign;
    showOn: OverlayShowOn;
    isOpen: boolean | undefined;
  }>(),
  {},
);

const themeProps = computed(() => buildThemeProps('overlay-scrim', {position: props.position}));

const themeMode = computed<'dark' | 'light' | null>(() => {
  if (props.scrim === 'dark') return 'dark';
  if (props.scrim === 'light') return 'light';
  return null;
});

/** 官方 getControlledVisibility（isOpen 定义时）。 */
function controlledClasses(isOpen: boolean): string[] {
  const classes: string[] = [];
  if (isOpen) {
    classes.push('astryx-overlay-scrim--visible');
    if (props.position === 'bottom') {
      classes.push('astryx-overlay-scrim--visible-bottom');
    }
    if (props.position === 'top') {
      classes.push('astryx-overlay-scrim--visible-top');
    }
  } else {
    classes.push('astryx-overlay-scrim--hidden');
    if (props.position === 'bottom') {
      classes.push('astryx-overlay-scrim--hidden-bottom');
    }
    if (props.position === 'top') {
      classes.push('astryx-overlay-scrim--hidden-top');
    }
  }
  return classes;
}

/** 官方 getShowOnVisibility（CSS 驱动时）。 */
function showOnClasses(showOn: OverlayShowOn): string[] {
  switch (showOn) {
    case 'always':
      return controlledClasses(true);
    case 'hover':
    case 'hover-or-focus':
      return [
        'astryx-overlay-scrim--hover-reveal',
        props.position === 'bottom' && 'astryx-overlay-scrim--hover-reveal-bottom',
        props.position === 'top' && 'astryx-overlay-scrim--hover-reveal-top',
      ].filter((value): value is string => typeof value === 'string');
    case 'focus':
      return [
        'astryx-overlay-scrim--focus-reveal',
        props.position === 'bottom' && 'astryx-overlay-scrim--focus-reveal-bottom',
        props.position === 'top' && 'astryx-overlay-scrim--focus-reveal-top',
      ].filter((value): value is string => typeof value === 'string');
  }
}

const scrimClass = computed(() => {
  const classes: string[] = [
    `astryx-overlay-scrim--position-${props.position}`,
    `astryx-overlay-scrim--align-${props.align}`,
  ];
  if (props.scrim === 'dark') classes.push('astryx-overlay-scrim--scrim-dark');
  if (props.scrim === 'light') classes.push('astryx-overlay-scrim--scrim-light');
  if (props.isOpen !== undefined) {
    classes.push(...controlledClasses(props.isOpen));
  } else {
    classes.push(...showOnClasses(props.showOn));
  }
  return classes;
});

const inert = computed<true | undefined>(() =>
  props.isOpen !== undefined && !props.isOpen ? true : undefined,
);
</script>

<style>
@layer astryx-base {
  /* ---- base（官方 OverlayScrim.stylex.ts） -------------------------------- */
  .astryx-overlay-scrim {
    position: absolute;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-2);
    padding: var(--spacing-3);
    pointer-events: none;
    transition-property: opacity, visibility, transform, clip-path;
    transition-behavior: allow-discrete;
    transition-duration: calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0))), calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0))), calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0))), 0s;
    transition-timing-function: var(--ease-standard);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-overlay-scrim {
      transition-duration: 0s;
    }
  }

  /* ---- position variants -------------------------------------------------- */
  .astryx-overlay-scrim--position-fill {
    inset: 0;
  }
  .astryx-overlay-scrim--position-bottom {
    inset-inline: 0;
    bottom: 0;
  }
  .astryx-overlay-scrim--position-top {
    inset-inline: 0;
    top: 0;
  }

  /* ---- alignment ---------------------------------------------------------- */
  .astryx-overlay-scrim--align-start {
    align-items: flex-start;
    justify-content: flex-start;
  }
  .astryx-overlay-scrim--align-center {
    align-items: center;
    justify-content: center;
  }
  .astryx-overlay-scrim--align-end {
    align-items: flex-end;
    justify-content: flex-start;
  }

  /* ---- scrim backgrounds -------------------------------------------------- */
  .astryx-overlay-scrim--scrim-dark {
    background-color: var(--color-overlay);
  }
  .astryx-overlay-scrim--scrim-light {
    background-color: color-mix(in srgb, white 60%, transparent);
  }

  /* ---- hidden / visible --------------------------------------------------- */
  .astryx-overlay-scrim--hidden {
    opacity: 0;
    visibility: hidden;
  }
  .astryx-overlay-scrim--hidden-bottom {
    transform: translateY(100%);
  }
  .astryx-overlay-scrim--hidden-top {
    transform: translateY(-100%);
  }
  .astryx-overlay-scrim--visible {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: translateY(0);
  }
  @starting-style {
    .astryx-overlay-scrim--visible {
      opacity: 0;
    }
    .astryx-overlay-scrim--visible-bottom {
      opacity: 0;
      transform: translateY(100%);
    }
    .astryx-overlay-scrim--visible-top {
      opacity: 0;
      transform: translateY(-100%);
    }
  }

  /* ---- CSS 驱动：祖先 hover + focus（可访问默认） ------------------------- */
  .astryx-overlay-scrim--hover-reveal {
    opacity: 0;
    clip-path: inset(50%);
    transition-delay: 0s, 0s, 0s, calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0)));
    pointer-events: none;
  }
  @media (hover: hover) {
    .astryx-overlay:hover .astryx-overlay-scrim--hover-reveal,
    .astryx-overlay__scope:hover .astryx-overlay-scrim--hover-reveal {
      opacity: 1;
      clip-path: none;
      pointer-events: auto;
    }
  }
  /* Keep hidden controls in the tab order. Clip pointer hits until the
     first painted frame of the fade, or reveal immediately for focus. */
  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    .astryx-overlay:hover .astryx-overlay-scrim--hover-reveal,
    .astryx-overlay__scope:hover .astryx-overlay-scrim--hover-reveal {
      transition-delay: 0s, 0s, 0s, calc(1ms * (1 - var(--_astryx-reduced-motion, 0)));
    }
  }
  .astryx-overlay:focus-within .astryx-overlay-scrim--hover-reveal,
  .astryx-overlay__scope:focus-within .astryx-overlay-scrim--hover-reveal {
    opacity: 1;
    clip-path: none;
    transition-delay: 0s;
    pointer-events: auto;
  }
  .astryx-overlay-scrim--hover-reveal-bottom {
    transform: translateY(100%);
  }
  @media (hover: hover) {
    .astryx-overlay:hover .astryx-overlay-scrim--hover-reveal-bottom,
    .astryx-overlay__scope:hover .astryx-overlay-scrim--hover-reveal-bottom {
      transform: translateY(0);
    }
  }
  .astryx-overlay:focus-within .astryx-overlay-scrim--hover-reveal-bottom,
  .astryx-overlay__scope:focus-within .astryx-overlay-scrim--hover-reveal-bottom {
    transform: translateY(0);
  }
  .astryx-overlay-scrim--hover-reveal-top {
    transform: translateY(-100%);
  }
  @media (hover: hover) {
    .astryx-overlay:hover .astryx-overlay-scrim--hover-reveal-top,
    .astryx-overlay__scope:hover .astryx-overlay-scrim--hover-reveal-top {
      transform: translateY(0);
    }
  }
  .astryx-overlay:focus-within .astryx-overlay-scrim--hover-reveal-top,
  .astryx-overlay__scope:focus-within .astryx-overlay-scrim--hover-reveal-top {
    transform: translateY(0);
  }

  /* ---- CSS 驱动：仅 focus-within ------------------------------------------ */
  .astryx-overlay-scrim--focus-reveal {
    opacity: 0;
    clip-path: inset(50%);
    transition-delay: 0s, 0s, 0s, calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0)));
    pointer-events: none;
  }
  .astryx-overlay:focus-within .astryx-overlay-scrim--focus-reveal,
  .astryx-overlay__scope:focus-within .astryx-overlay-scrim--focus-reveal {
    opacity: 1;
    clip-path: none;
    transition-delay: 0s;
    pointer-events: auto;
  }
  .astryx-overlay-scrim--focus-reveal-bottom {
    transform: translateY(100%);
  }
  .astryx-overlay:focus-within .astryx-overlay-scrim--focus-reveal-bottom,
  .astryx-overlay__scope:focus-within .astryx-overlay-scrim--focus-reveal-bottom {
    transform: translateY(0);
  }
  .astryx-overlay-scrim--focus-reveal-top {
    transform: translateY(-100%);
  }
  .astryx-overlay:focus-within .astryx-overlay-scrim--focus-reveal-top,
  .astryx-overlay__scope:focus-within .astryx-overlay-scrim--focus-reveal-top {
    transform: translateY(0);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-overlay-scrim--hover-reveal,
    .astryx-overlay-scrim--focus-reveal {
      transition-delay: 0s;
    }
  }
}
</style>
