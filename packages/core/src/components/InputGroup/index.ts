// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/InputGroup/index.ts 的导出集合（Vue 增补项已标注）。

/**
 * @file index.ts
 * @output 与官方 InputGroup/index.ts 对齐的导出集合
 * @position 组件入口；由 packages/core/src/index.ts 重新导出（Lead 统一生成）。
 *
 * 官方导出：InputGroup / InputGroupProps / InputGroupSize / InputGroupText /
 * InputGroupTextProps / useInputGroup / InputGroupContextValue。
 *
 * Vue 增补：InputGroupContext / InputGroupInternalContext / useInputGroupContext /
 * useInputGroupInternal / useSize（官方是独立 SizeContext 模块）、groupStyles
 * （官方 groupStyles.ts 内部导出）、inputGroupItemProps（官方内部常量）。
 */

export {default as InputGroup} from './InputGroup.vue';
export type {InputGroupProps, InputGroupSize} from './InputGroup.types';

export {default as InputGroupText} from './InputGroupText.vue';
export type {InputGroupTextProps} from './InputGroup.types';

export {
  InputGroupContext,
  InputGroupInternalContext,
  useInputGroup,
  useInputGroupContext,
  useInputGroupInternal,
  useSize,
} from './InputGroupContext';
export type {
  InputGroupContextValue,
  InputGroupInternalContextValue,
} from './InputGroupContext';

export {inputGroupItemProps, groupStyles} from './groupStyles';
