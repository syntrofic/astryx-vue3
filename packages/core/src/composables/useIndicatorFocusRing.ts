// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useIndicatorFocusRing.tsx（95 行）

/**
 * @file useIndicatorFocusRing.ts
 * @input 包裹「仅指示器」的容器元素 ref + 是否禁用
 * @output `focusProps`（focusin/focusout 处理器）：把标准焦点环画在指示器自身的
 *   元素上
 * @position 供「可聚焦的 input 视觉隐藏、焦点环必须落在形状正确的指示器上」的
 *   控件使用（CheckboxInput / RadioListItem / SegmentedControl…）。
 *
 * 官方语义逐条保留：
 * - 只有指示器自身的元素能决定环的形状（`outline` 跟随它的 border-radius）；
 * - 主题可替换指示器，替换件可能丢掉任何 prop —— 由 owner 在聚焦时**写内联样式**
 *   （React 重渲染替换 className，但按属性更新 style；Vue 同理）；
 * - 只对 `:focus-visible` 画环，保留浏览器启发式（含 `focus({focusVisible:true})`）；
 * - 禁用控件不可聚焦，跳过。
 *
 * 与官方的差异：容器 ref 在 Vue 里可能是 `null`（挂载前）或组件实例；本实现只
 * 读取 DOM 元素的 `firstElementChild`。
 */

import {toValue, type MaybeRefOrGetter} from 'vue';
import {FOCUS_OUTLINE_PARTS, FOCUS_OUTLINE_PARTS_NONE} from '../utils/focusOutline.stylex';
import {isHTMLElement} from './nodeType';

export interface UseIndicatorFocusRingReturn {
  /** 展开到「拥有可聚焦 input 的元素」上（Vue 模板：`@focusin` / `@focusout`）。 */
  focusProps: {
    onFocus: (event: FocusEvent) => void;
    onBlur: () => void;
  };
}

/**
 * 把标准焦点环画在 `containerRef` 里唯一的指示器元素上。
 *
 * @param containerRef 只包裹指示器的容器（它的第一个元素子节点就是绘制目标）。
 * @param isDisabled 禁用时跳过（禁用控件不可聚焦）。
 */
export function useIndicatorFocusRing(
  containerRef: MaybeRefOrGetter<HTMLElement | null>,
  isDisabled: MaybeRefOrGetter<boolean> = false,
): UseIndicatorFocusRingReturn {
  function paint(on: boolean): void {
    const container = toValue(containerRef);
    const indicator = container?.firstElementChild;
    if (isHTMLElement(indicator)) {
      Object.assign(
        indicator.style,
        on ? FOCUS_OUTLINE_PARTS : FOCUS_OUTLINE_PARTS_NONE,
      );
    }
  }

  function onFocus(event: FocusEvent): void {
    if (toValue(isDisabled)) return;
    const target = event.target;
    // jsdom 的 :focus-visible 支持有限；selector 不可用时按「可见」处理
    // （与 Tooltip 的既有处理一致）。
    if (isHTMLElement(target)) {
      let visible = true;
      try {
        visible = target.matches(':focus-visible');
      } catch {
        visible = true;
      }
      if (!visible) return;
    }
    paint(true);
  }

  function onBlur(): void {
    paint(false);
  }

  return {focusProps: {onFocus, onBlur}};
}
