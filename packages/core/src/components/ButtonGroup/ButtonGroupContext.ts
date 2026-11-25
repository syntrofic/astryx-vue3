// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ButtonGroup/ButtonGroupContext.ts
//           + src/SizeContext/SizeContext.ts（useSize 的组内尺寸来源）

/**
 * @file ButtonGroup.context.ts
 * @input Vue provide/inject
 * @output ButtonGroupContext / useButtonGroup / ButtonGroupOrientation /
 *   ButtonGroupContextValue
 * @position 组上下文；Button 读取它以获得组内样式与组禁用状态。

 */

import {inject} from 'vue';
import {createLayerScopedContext} from '../Layer/layerScopedContext';

export type ButtonGroupOrientation = 'horizontal' | 'vertical';

export interface ButtonGroupContextValue {
  orientation: ButtonGroupOrientation;
  isDisabled: boolean;
}

/** 与 Button 的 ButtonSize 同义；此处单独命名避免循环 import 运行时求值。 */
export type ButtonSizeForGroup = 'sm' | 'md' | 'lg';

export const ButtonGroupContext = createLayerScopedContext<ButtonGroupContextValue | null>(
  'ButtonGroupContext',
  1,
  null,
);

/**
 * Hook for Button to detect when it's inside a ButtonGroup.
 * Returns null when used outside a group.
 */
export function useButtonGroup(): ButtonGroupContextValue | null {
  return inject(ButtonGroupContext, null);
}
