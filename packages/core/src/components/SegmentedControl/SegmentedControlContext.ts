// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SegmentedControl/SegmentedControlContext.ts

/**
 * @file SegmentedControlContext.ts
 * @input —
 * @output SegmentedControlContext（Vue InjectionKey）+ 类型 + useSegmentedControlContext
 * @position SegmentedControl → SegmentedControlItem 共享 value/onChange/size/
 *   layout/isDisabled/disabledReasonID/isTouchPresentation。
 *
 * 语义差异：官方 `createLayerScopedContext`，Vue 版用普通 InjectionKey；
 * item 在 control 外使用时与官方一样抛出错误（官方 hook 的行为）。
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import {inject} from 'vue';

export type SegmentedControlSize = 'sm' | 'md' | 'lg';
export type SegmentedControlLayout = 'hug' | 'fill';

export interface SegmentedControlContextValue {
  value: string;
  onChange: (value: string) => void;
  size: SegmentedControlSize;
  layout: SegmentedControlLayout;
  isDisabled: boolean;
  /** 组禁用原因的 tooltip id。 */
  disabledReasonID?: string;
  /** 由主指针粗细决定的触屏呈现。 */
  isTouchPresentation?: boolean;
}

export const SegmentedControlContext = createLayerScopedContext<SegmentedControlContextValue | null>(
  'SegmentedControlContext',
  1,
  null,
);

export const SEGMENTED_CONTROL_CONTEXT_DEFAULT: SegmentedControlContextValue | null = null;

/** 官方 `useSegmentedControlContext`：不在 SegmentedControl 内时抛出。 */
export function useSegmentedControlContext(): SegmentedControlContextValue {
  const ctx = inject(SegmentedControlContext, null);
  if (ctx == null) {
    throw new Error(
      'useSegmentedControlContext must be used within SegmentedControl. ' +
        'Wrap your SegmentedControlItem in <SegmentedControl>.',
    );
  }
  return ctx;
}
