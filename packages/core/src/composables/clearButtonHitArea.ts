// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Field/InputClearButton.tsx 的命中带部分
// （PART_REACH / clearButtonGrowth / CLEAR_BUTTON_HIT_AREA）

/**
 * @file clearButtonHitArea.ts
 * @input `utils/hitArea` 的 `clampedHitInsets` / `HitRect` / `HitInsets`
 * @output `CLEAR_BUTTON_HIT_AREA`：输入框清除按钮的触摸命中区 options（向相邻
 *   部件最多外扩 `PART_REACH`）
 * @position Core 内部工具。官方把这三个符号放在 `Field/InputClearButton.tsx`
 *   内部；Vue 仓库的清除按钮分散在 `Field/InputClearButton.vue` 与各组合输入的
 *   `*ClearButton.vue`（官方同：每个输入各持一份调用点），因此把共享 options
 *   提到 `composables/`，由每个调用点 `provideButtonHitArea(CLEAR_BUTTON_HIT_AREA)`
 *   提供，行为与官方 `InputClearButton` 的 `ButtonHitAreaContext` 一致。
 *
 * 官方语义：
 * - 命中带向最小目标（44px）扩张，并在到输入框其它部件（chevron、状态图标、
 *   spinner）间隙的一半停住：落在部件上的轻点是输入框的。
 * - 输入框部件自身不可交互，因此没有命中区邻居阻止带；对旁边的部件，带最多
 *   外扩 `PART_REACH = 2px`（WebKit 会把轻点朝附近可点击元素调整）。
 */

import {clampedHitInsets, type HitInsets, type HitRect} from './hitArea';
import {BUTTON_HIT_AREA} from './buttonHitArea';
import type {TouchHitAreaOptions} from './useTouchHitArea';

/** WebKit 邻近点击调整：带朝旁边的部件最多外扩这么多 px。 */
export const PART_REACH = 2;

/**
 * 清除按钮命中带各侧扩张多少：向最小目标扩张，并在到输入框其它部件的间隙的
 * 一半停住；对旁边的部件也止于 `PART_REACH`。
 */
export function clearButtonGrowth(
  target: HitRect,
  toLayout: (rect: HitRect) => HitRect,
  element: HTMLElement,
): HitInsets {
  const parts: HitRect[] = [];
  for (const part of element.parentElement?.children ?? []) {
    const box = part.getBoundingClientRect();
    if (part !== element && box.width > 0 && box.height > 0) {
      parts.push(
        toLayout({
          left: box.left,
          top: box.top,
          right: box.right,
          bottom: box.bottom,
        }),
      );
    }
  }
  const insets = {...clampedHitInsets(target, parts)};
  for (const rect of parts) {
    if (rect.top < target.bottom && target.top < rect.bottom) {
      if (rect.left >= target.right) {
        insets.right = Math.min(insets.right, PART_REACH);
      } else if (rect.right <= target.left) {
        insets.left = Math.min(insets.left, PART_REACH);
      }
    }
  }
  return insets;
}

/** 官方 `CLEAR_BUTTON_HIT_AREA = {...BUTTON_HIT_AREA, growth: clearButtonGrowth}`。 */
export const CLEAR_BUTTON_HIT_AREA: TouchHitAreaOptions = {
  ...BUTTON_HIT_AREA,
  growth: clearButtonGrowth,
};
