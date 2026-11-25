// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/TopNavMegaMenu.tsx（panelAnimation）

/**
 * @file topNavPanelMotion.ts
 * @input TopNav 家族浮层（TopNavHeading / TopNavMenu / TopNavMegaMenu 的 Layer 面板）
 * @output `prepareTopNavPanel` / `playTopNavPanelEntrance` / `stopTopNavPanelMotion`
 * @position TopNav 家族面板入场动画。**P1-M3：播放已接共享 motion 层**
 *   （`packages/core/src/motion/`），不再由 CSS transition 承担。
 *
 * 官方 `TopNavMegaMenu.tsx :: panelAnimation` 用 CSS transition 声明面板入场：
 * `opacity 0 → 1`、`transform translateY(-4px) → 0`，时长 `--duration-medium-min`、
 * easing `--ease-standard`，`transition-behavior: allow-discrete`；Reduce Motion 下
 * 面板不升起（`transform: none`），手指（coarse）用 200ms easeInOut 交叉淡入，
 * 鼠标直接出现。TopNavHeading / TopNavMenu 的浮层由 `usePopover` 的 surface
 * motion 播放（本仓库由 `Layer` 的入场 keyframes 近似）。
 *
 * Vue 版把「怎么播」交给共享 animator：
 * - `animatorFor(layer)`：同一层元素全局唯一动画器（多路动画共享一条轨道），
 *   浏览器支持 Web Animations 时曲线交给合成器；
 * - 曲线用共享 motion role `springs.menuOpen`（`motion/uikit/springs.ts`，
 *   按元素所在主题的 tempo 解析，主题调速度对它生效）；
 * - Reduce Motion 读共享 `themeReducesMotion(layer)`：主题标记（
 *   `data-astryx-reduced-motion`）与读者 `prefers-reduced-motion` 都按共享
 *   animator 的规划处理 —— 面板不升起，coarse 走共享 `reducedMotionCrossFade`
 *   （200ms / easeInOut），fine 直接出现。
 *
 * 最终状态与官方一致：`opacity: 1`、无位移。层元素的 CSS 声明仍保留在组件
 * `<style>`（供 L3 parity 对齐与关闭态终态），但运行时用内联
 * `animation-name: none` / `transition-property: none` 关掉 CSS 播放，避免与
 * animator 抢同一元素（内联样式优先于样式表）。
 *
 * 未做退出动画：`Layer` 关闭即卸载（见 `docs/parity/Layer.md` 已登记差异），
 * 面板没有「保留到动画结束」的窗口；关闭编排（`useTopNavPanel` 的 showDelay /
 * hideDelay / click guard）保持原样。
 */

import {animatorFor} from '../../motion/animator';
import {themeReducesMotion} from '../../motion/themeReducesMotion';
import {MENU_OPEN_SPRING} from '../../motion/uikit/springs';

/** 官方 `panelAnimation` 的入场位移：面板从触发处上方升起 4px。 */
const ENTER_OFFSET_PX = -4;

/** 面板元素所在的 Layer 运行时根元素（面板内容由 `Layer` 的默认插槽渲染）。 */
function layerRootOf(panel: HTMLElement | null): HTMLElement | null {
  return panel?.closest<HTMLElement>('.astryx-layer__root') ?? null;
}

/**
 * 面板元素挂载后同步调用：找到层根元素、把 CSS 播放关掉，并写入入场起点。
 * 返回层根元素（供 `playTopNavPanelEntrance` / `stopTopNavPanelMotion` 复用）。
 */
export function prepareTopNavPanel(
  panel: HTMLElement | null,
): HTMLElement | null {
  const layer = layerRootOf(panel);
  if (layer == null) {
    return null;
  }
  // 播放权交给共享 animator：官方 panelAnimation 的 transition 与 Layer 自带的
  // 入场 keyframes 都不再运行（内联样式覆盖样式表声明）。
  layer.style.setProperty('animation-name', 'none');
  layer.style.setProperty('transition-property', 'none');
  const animator = animatorFor(layer);
  // Reduce Motion 走共享 motion 层：主题标记与读者偏好取并集。
  const reduced =
    themeReducesMotion(layer) || animator.reducedMotion() !== 'off';
  animator.set({opacity: 0, y: reduced ? 0 : ENTER_OFFSET_PX});
  return layer;
}

/**
 * 播放入场：`opacity 0 → 1`、`y` 位移 → 0。非 Reduce Motion 用共享 motion role
 * `springs.menuOpen`；Reduce Motion 由 animator 按共享规划交叉淡入 / 立即出现。
 */
export function playTopNavPanelEntrance(layer: HTMLElement | null): void {
  if (layer == null) {
    return;
  }
  animatorFor(layer).animate({opacity: 1, y: 0}, {spring: MENU_OPEN_SPRING});
}

/** 面板关闭/卸载时停掉未完成的入场（避免帧回调写到已卸载元素）。 */
export function stopTopNavPanelMotion(layer: HTMLElement | null): void {
  if (layer == null) {
    return;
  }
  animatorFor(layer).stop();
}
