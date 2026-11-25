// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Text/index.ts

/**
 * @file Text 组件导出
 * @position 文本组件组入口；Heading 亦由此 re-export（与官方一致）。
 */

export {default as Text} from './Text.vue';
export type {TextProps} from './Text.types';

export {
  Heading,
  type HeadingProps,
  type HeadingLevel,
  type HeadingType,
  type HeadingTypeMap,
} from '../Heading';

// 共享排版类型（官方从 '../theme/types' re-export）
export type {
  TextType,
  BuiltinTextType,
  TextSize,
  TextColor,
  BuiltinTextColor,
  TextColorMap,
  TextWeight,
  TextDisplay,
  TextJustify,
  WordBreak,
  TextWrap,
  TextElement,
  ProseElement,
  TextXStyleAllowed,
  LayerPlacement,
} from './Text.types';

// 高级用法的截断检测（官方公开导出）
export {
  useTruncation,
  type UseTruncationOptions,
  type UseTruncationReturn,
} from './useTruncation';
