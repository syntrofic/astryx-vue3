// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Timer/Timer.tsx（274 行，类型部分）

/**
 * @file Timer.types.ts
 * @input 无（纯类型）
 * @output TimerProps / TimerFormat 以及与官方 .d.ts 对齐的公共类型
 * @position Timer 的公共类型面；`BaseProps` 由官方 `../BaseProps` 投影而来。
 */

import type {CSSProperties} from 'vue';
import type {XStyle} from '../../utils';
import type {TextColor, TextSize, TextType, TextWeight} from '../Text';

/**
 * Timer 的展示形态。
 * - `elapsed`：紧凑时长（"2m 08s"；超过一小时后按分钟刷新）
 * - `clock`：秒表读数（"2:08" / "1:02:08"）
 */
export type TimerFormat = 'elapsed' | 'clock';

/**
 * 所有组件的公共基础 props（官方 BaseProps 的 Vue 投影）。
 * 与 Text/Icon 等组件一致：`xstyle` / `className` / `style` 合并进 **Text 包裹层**。
 */
export interface BaseProps {
  /** 普通 CSS 属性对象（或数组）；合并进 Text 包裹层内联样式。 */
  xstyle?: XStyle;
  /** 迁移别名：React 的 className → Vue 的 class（作用于 Text 包裹层）。 */
  className?: string;
  /** Text 包裹层内联样式；优先级高于 xstyle。 */
  style?: CSSProperties;
}

/**
 * Timer props（官方 `TimerProps extends Omit<BaseProps<HTMLTimeElement>, 'dateTime'>`）。
 */
export interface TimerProps extends BaseProps {
  /** Unix time in milliseconds when the measured operation began. 省略 = 从挂载时刻开始计时。 */
  startTime?: number;
  /** 标准时长表示。@default 'elapsed' */
  format?: TimerFormat;
  /** 语义文本类型（与 Timestamp 的排版行为一致）。@default 'supporting' */
  type?: TextType;
  /** 显式字号覆盖（覆盖 type 推导的字号）。 */
  size?: TextSize;
  /** 文本颜色。@default 'secondary' */
  color?: TextColor;
  /** 字重覆盖。 */
  weight?: TextWeight;
}
