// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Timestamp/Timestamp.tsx（类型部分）+ tooltipEntries.ts

/**
 * @file Timestamp.types.ts
 * @input 无（纯类型）
 * @output TimestampProps / TimestampFormat / TimestampTooltipEntry / TimestampTooltipFormat
 * @position Timestamp 公共类型面；与官方 index.ts 导出集合一致。
 */

import type {CSSProperties} from 'vue';
import type {LinkComponentType} from '../Link/Link.types';
import type {XStyle} from '../../utils';
import type {TextColor, TextSize, TextType, TextWeight} from '../Text';
import type {InstantFormat} from './Timestamp.format';

/** 所有组件的公共基础 props（官方 BaseProps 的 Vue 投影）。 */
export interface BaseProps {
  /** 普通 CSS 属性对象（或数组）；合并进 Text 包裹层内联样式。 */
  xstyle?: XStyle;
  /** 迁移别名：React 的 className → Vue 的 class（作用于 Text 包裹层）。 */
  className?: string;
  /** Text 包裹层内联样式；优先级高于 xstyle。 */
  style?: CSSProperties;
}

/**
 * The display format for a Timestamp.
 * - `'relative'`: "2 hours ago", "yesterday", "now"
 * - `'relative_short'`: "2h ago", "1d ago", "now"
 * - `'auto'`: Relative for recent times, `date_time` for older
 * - `'date'`: "Mar 21, 2025"
 * - `'date_long'`: "March 21, 2025"
 * - `'date_weekday'`: "Wed, Mar 21, 2025"
 * - `'date_time'`: "Mar 21, 2025, 2:51 PM"
 * - `'time'`: "2:51 PM"
 * - `'system_date'`: "2025-03-21"
 * - `'system_date_time'`: "2025-03-21 14:51:53"
 * - `'system_time'`: "14:51:53"
 * - `'unix_seconds'`: "1742565113"
 */
export type TimestampFormat =
  | 'relative'
  | 'relative_short'
  | 'auto'
  | 'date'
  | 'date_long'
  | 'date_weekday'
  | 'date_time'
  | 'time'
  | 'system_date'
  | 'system_date_time'
  | 'system_time'
  | 'unix_seconds';

/** 官方 `TimestampTooltipFormat`（= InstantFormat）。 */
export type TimestampTooltipFormat = InstantFormat;

/** One line of the Timestamp tooltip（官方 `TimestampTooltipEntry`）。 */
export interface TimestampTooltipEntry {
  /** IANA 时区标识；省略 = 跟随 Timestamp 的 `timezoneID` 或宿主时区；`'local'` = 始终宿主时区。 */
  timezoneID?: string;
  /** 该行渲染方式。@default 'full' */
  format?: TimestampTooltipFormat;
  /** 显示在时间旁的文字（已由调用方翻译）。 */
  label?: string;
  /** 该行是否显示复制按钮。@default false */
  isCopyable?: boolean;
}

/** A rendered tooltip line（官方 `TimestampTooltipLine`）。 */
export interface TimestampTooltipLine {
  label?: string;
  /** 该行所在时区的长名称（无 label 的行用它作可访问名）。 */
  zoneName: string;
  value: string;
  isCopyable: boolean;
}

/** Timestamp props（官方 `TimestampProps extends BaseProps<HTMLTimeElement>`）。 */
export interface TimestampProps extends BaseProps {
  /** A safe destination turns the timestamp into a link and owns the hover card. */
  href?: string;
  as?: LinkComponentType;
  target?: string;
  rel?: string;
  /** The date/time to display. Accepts Unix timestamps (seconds) or ISO 8601 strings. */
  value: string | number;
  /** Display format. @default 'auto' */
  format?: TimestampFormat;
  /** IANA 时区标识（绝对格式的渲染时区）；省略或 `'local'` = 宿主时区。 */
  timezoneID?: string;
  /** `'auto'` 从相对切到 date_time 的阈值（秒）。@default 604800 */
  autoThreshold?: number;
  /** 是否在 hover/键盘聚焦时显示完整时间卡片。@default true */
  hasTooltip?: boolean;
  /** hover 卡片逐行配置（`hasTooltip={false}` 时不显示）。 */
  tooltipEntries?: ReadonlyArray<TimestampTooltipEntry>;
  /** 是否在 date_time / time 文本后附加时区缩写。@default false */
  isTimezoneShown?: boolean;
  /** 相对时间是否实时刷新。@default false */
  isLive?: boolean;
  /** 语义文本类型。@default 'supporting' */
  type?: TextType;
  /** 显式字号覆盖。 */
  size?: TextSize;
  /** 文本颜色。@default 'secondary' */
  color?: TextColor;
  /** 字重覆盖。 */
  weight?: TextWeight;
  /** Test ID for testing frameworks. */
  'data-testid'?: string;
}
