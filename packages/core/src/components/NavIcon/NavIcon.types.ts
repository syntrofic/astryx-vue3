// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/NavIcon/NavIcon.tsx（类型部分）

import type {VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

/** 官方 `NavIconProps` 的 Vue 映射。 */
export interface NavIconProps {
  /** 圆形背景内的图标元素（也可通过默认插槽传入）。 */
  icon?: VNodeChild;
  className?: string;
  /** 普通 CSS 属性对象（ADR-5）。 */
  xstyle?: XStyle;
}
