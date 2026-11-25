// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Button/buttonHitArea.ts（29 行）

/**
 * @file buttonHitArea.ts
 * @input 共享 context 与触摸命中区 options 类型
 * @output `BUTTON_HIT_AREA`（Button 传给 useTouchHitArea 的默认 options）与
 *   `ButtonHitAreaContext` 的 Vue 等价（InjectionKey + provide/inject）
 * @position Core 内部。渲染 Button 且需要不同命中带的 Core 部件（如
 *   InputClearButton）提供自己的 options。
 *
 * 官方 `createSharedContext('ButtonHitAreaContext', 1, BUTTON_HIT_AREA)` 在 Vue
 * 里是 `InjectionKey<TouchHitAreaOptions>` + `provide`/`inject`（带默认值）。
 */

import {inject, provide, type InjectionKey} from 'vue';
import type {TouchHitAreaOptions} from './useTouchHitArea';

// 命中带画在内容包装层上，因此带上的轻点落在后代上。Button 的内容永不画到
// 自己盒子外，所以这种更近邻居的轻点是邻居的，不是这个按钮的。
export const BUTTON_HIT_AREA: TouchHitAreaOptions = {
  ownsDescendantTouches: false,
};

/** 官方 `ButtonHitAreaContext`：Button 的命中区 options。 */
export const BUTTON_HIT_AREA_KEY: InjectionKey<TouchHitAreaOptions> =
  Symbol('ButtonHitAreaContext');

/** 在 Button 的祖先上提供一组命中区 options（官方 `<ButtonHitAreaContext value>`）。 */
export function provideButtonHitArea(options: TouchHitAreaOptions): void {
  provide(BUTTON_HIT_AREA_KEY, options);
}

/** 读取祖先提供的命中区 options；没有时回到官方默认 `BUTTON_HIT_AREA`。 */
export function useButtonHitAreaOptions(): TouchHitAreaOptions {
  return inject(BUTTON_HIT_AREA_KEY, BUTTON_HIT_AREA);
}
