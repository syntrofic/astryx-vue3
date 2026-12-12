<template>
  <button
    :ref="setButtonEl"
    v-bind="pickDataAttributes(attrs)"
    type="button"
    :aria-label="label ?? defaultLabel"
    :aria-describedby="tipId || undefined"
    :aria-expanded="isPinned ? 'true' : 'false'"
    :aria-controls="isShown ? tooltipIdOf(tipId) : undefined"
    :class="rootClass()"
    :style="rootStyle()"
    @pointerdown.capture="handlePointerDownCapture"
    @click="handleClick">
    <Icon icon="info" :size="size" />
  </button>
  <TooltipLayer />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.23 src/InfoTip/InfoTip.tsx

/**
 * @file InfoTip.vue
 * @input content / label / size / xstyle / className / style
 * @output 一个带信息图标的命名按钮：hover 与键盘焦点预览帮助；点击/轻点/Enter/
 *   Space 钉住，直到 Escape、再次按下、外部按下或焦点离开
 * @position Core 组件；组合 Icon 与共享 Tooltip 控制器。
 *
 * 官方语义（保留）：
 * - `aria-label`（默认 `t('@astryx.infoTip.label')` = "More information"）、`aria-describedby` 引用提示内容、
 *   `aria-expanded` = 是否钉住、`aria-controls` = 仅在显示时指向 tooltip。
 * - 鼠标/笔按下预览时先 show()，click 再钉住；第二次点击关闭。
 * - Escape 由 tooltip 的共享关闭栈处理，组件自身没有 Escape 监听（一次按键只关一层）。
 *
 * 已登记差异（docs/parity/InfoTip.md）：
 * - 官方 InfoTip 的按钮没有 Astryx 稳定类（themeProps 目标不存在），Vue 版同样
 *   只使用内部 BEM 类 `astryx-info-tip__trigger`（docs/02 §3.1 的例外，官方现状）。
 */

import {computed, normalizeStyle, ref, useAttrs, useSlots, type CSSProperties} from 'vue';
import {cx, pickDataAttributes, toStyle} from '../../utils';
import {Icon} from '../Icon';
import {resolveAnchor} from '../Layer';
import {useTouchHitArea} from '../../composables/useTouchHitArea';
import {useTooltip} from '../Tooltip';
import {tooltipIdOf} from '../Tooltip/tooltipPresentInterest';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/InfoTip/InfoTip.generated';
import type {InfoTipProps} from './InfoTip.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxInfoTip', inheritAttrs: false});

const props = withDefaults(defineProps<InfoTipProps>(), {
  size: 'sm',
});

const attrs = useAttrs();
const slots = useSlots();
const t = useComponentTranslator();
/** 官方 `aria-label={label ?? t('@astryx.infoTip.label')}`。 */
const defaultLabel = computed(() => t('@astryx.infoTip.label'));

const buttonEl = ref<HTMLButtonElement | null>(null);
// 官方 `const hitAreaRef = useTouchHitArea(true)`：粗指针下按钮自身画不可见
// 命中带（::after），向 44 px 扩张且不抢邻居。
const hitAreaRef = useTouchHitArea(true);
const isPinned = ref(false);
const isShown = ref(false);
const tooltip = useTooltip({
  onShow: () => { isShown.value = true; },
  onHide: () => {
    isShown.value = false;
    isPinned.value = false;
  },
});
const tipId = tooltip.describedBy;
const TooltipLayer = () => tooltip.renderTooltip(slots.content?.() ?? props.content);

function setButtonEl(instance: unknown): void {
  const element = resolveAnchor(instance) as HTMLButtonElement | null;
  if (buttonEl.value === element) return;
  buttonEl.value = element;
  hitAreaRef(element);
  tooltip.ref(element);
}

// 一次预览中的鼠标/笔按下：先 show()，让 hook 的 press-to-close 之后保持打开。
function handlePointerDownCapture(event: PointerEvent): void {
  if (
    event.button !== 0 ||
    event.pointerType === 'touch' ||
    isPinned.value ||
    !isShown.value
  ) {
    return;
  }
  tooltip.show();
}

// click / tap / Enter / Space：钉住；再次触发关闭。
function handleClick(event: MouseEvent): void {
  event.stopPropagation();
  event.preventDefault();
  if (isPinned.value) {
    tooltip.hide();
    isPinned.value = false;
    return;
  }
  tooltip.show();
  isPinned.value = true;
}

function rootClass() {
  return cx('astryx-info-tip__trigger', props.className, attrs.class as string | undefined);
}

function rootStyle() {
  const style = attrs.style == null ? undefined : normalizeStyle([attrs.style]) as CSSProperties;
  return toStyle(props.xstyle, props.style, style);
}

defineExpose({el: buttonEl, button: buttonEl});
</script>

<style>
@layer astryx-base {
  /* ---- trigger（官方 InfoTip.stylex.ts styles.trigger 逐条） -------------- */
  .astryx-info-tip__trigger {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    vertical-align: middle;
    padding: var(--spacing-0-5);
    margin: 0;
    border-style: none;
    background-color: transparent;
    border-radius: var(--radius-full);
    cursor: pointer;
    color: var(--color-icon-secondary);
    transition-property: color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }
  .astryx-info-tip__trigger:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  @media (hover: hover) {
    .astryx-info-tip__trigger:hover:where(:not(:disabled, [aria-disabled='true'])) {
      color: var(--color-icon-primary);
    }
  }

  /* ---- focusOutlineStyles.focusVisible（官方共享焦点环） ------------------ */
  .astryx-info-tip__trigger {
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }
  .astryx-info-tip__trigger:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* ---- touchHitAreaStyles.layer（官方 internal/touchHitArea.stylex.ts） ----
   * 粗指针下按钮自身的 `::after` 是不可见命中带：insets 由 useTouchHitArea
   * 测量写进 `--astryx-hit-inset-*`；clip-path 把按钮盒子掏空，内容保持自己的
   * 轻点。 */
  @media (pointer: coarse) {
    .astryx-info-tip__trigger::after {
      content: '';
      position: absolute;
      inset: calc((var(--astryx-hit-inset-top, 0px) + var(--_hit-border-top, 0px)) * -1) calc((var(--astryx-hit-inset-right, 0px) + var(--_hit-border-right, 0px)) * -1) calc((var(--astryx-hit-inset-bottom, 0px) + var(--_hit-border-bottom, 0px)) * -1) calc((var(--astryx-hit-inset-left, 0px) + var(--_hit-border-left, 0px)) * -1);
      clip-path: polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, var(--astryx-hit-inset-left, 0px) var(--astryx-hit-inset-top, 0px), calc(100% - var(--astryx-hit-inset-right, 0px)) var(--astryx-hit-inset-top, 0px), calc(100% - var(--astryx-hit-inset-right, 0px)) calc(100% - var(--astryx-hit-inset-bottom, 0px)), var(--astryx-hit-inset-left, 0px) calc(100% - var(--astryx-hit-inset-bottom, 0px)), var(--astryx-hit-inset-left, 0px) var(--astryx-hit-inset-top, 0px));
    }
  }
}
</style>
