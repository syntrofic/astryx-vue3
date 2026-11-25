// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useFocusReturnVisibility.ts

/**
 * @file useFocusReturnVisibility.ts
 * @output useFocusReturnVisibility / InteractionModality / ModalityReader
 * @position 自适应覆盖层的焦点返回策略：返回焦点时保留焦点，但按「最后一次输入
 *   方式」抑制仅由指针产生的焦点环。
 *
 * 官方语义：传入组件的 modality tracking（其 ref 挂在覆盖层元素或 trigger 上，
 * 读的是该元素所在 document 的最后输入 —— 同源 iframe / Document PiP 各自
 * 独立，而非页面全局）。`prepareFocusReturn` 在返回焦点前记录是否需要抑制；
 * `onFocusReturnTargetFocus` 在焦点落回目标时按键盘输入解除抑制；
 * `resetFocusReturn` 复位。
 *
 * 语义差异（Vue ↔ React）：
 * - 官方依赖 `utils/interactionModality` 的 `InteractionModalityTracking`
 *   （React ref 回调 + `readModality()`）。该工具尚未移植；Vue 版把参数收窄为
 *   只需要 `readModality: () => 'pointer' | 'keyboard'` 的最小结构，调用方
 *   可以用尚未移植的 tracking composable 或自己的实现传入。
 * - `isFocusRingSuppressed` 是只读 `Ref<boolean>`（模板自动解包），不再是
 *   plain boolean；其余函数语义一致。
 */

import {readonly, shallowRef, type Ref} from 'vue';

/** 最后一次输入方式。 */
export type InteractionModality = 'pointer' | 'keyboard';

/** 官方 `InteractionModalityTracking` 中本 hook 需要的最小读接口。 */
export interface ModalityReader {
  readModality: () => InteractionModality;
}

/** `useFocusReturnVisibility` 的返回值。 */
export interface UseFocusReturnVisibilityReturn {
  /** 当前是否应抑制焦点环（仅指针输入下返回焦点时为 true）。 */
  isFocusRingSuppressed: Readonly<Ref<boolean>>;
  /** 绑到焦点返回目标元素的 focus 监听上。 */
  onFocusReturnTargetFocus: () => void;
  /** 焦点返回前调用，记录是否抑制。 */
  prepareFocusReturn: () => void;
  /** 复位抑制状态。 */
  resetFocusReturn: () => void;
}

/**
 * 传入组件的唯一 modality tracking（其 ref 挂在覆盖层元素或 trigger 上），
 * 让焦点环跟随该元素所在 document 的最后输入。
 */
export function useFocusReturnVisibility({
  readModality,
}: ModalityReader): UseFocusReturnVisibilityReturn {
  const isFocusRingSuppressed = shallowRef(false);

  const prepareFocusReturn = (): void => {
    isFocusRingSuppressed.value = readModality() === 'pointer';
  };

  const resetFocusReturn = (): void => {
    isFocusRingSuppressed.value = false;
  };

  const onFocusReturnTargetFocus = (): void => {
    if (readModality() === 'keyboard') {
      isFocusRingSuppressed.value = false;
    }
  };

  return {
    isFocusRingSuppressed: readonly(isFocusRingSuppressed) as Readonly<
      Ref<boolean>
    >,
    onFocusReturnTargetFocus,
    prepareFocusReturn,
    resetFocusReturn,
  };
}
