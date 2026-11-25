// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/types.ts

/** 尺寸值：数字按 px 处理，字符串原样使用（如 '100%'、'50vh'）。 */
export type SizeValue = number | string;

/** 静止海拔（阴影）级别，映射到阴影令牌。 */
export type Elevation = 'none' | 'low' | 'med' | 'high';

/**
 * 间距刻度步进（映射到 --spacing-* 令牌）：
 * 0 = 0px · 0.5 = 2px · 1 = 4px · 1.5 = 6px · 2 = 8px · 3 = 12px
 * 4 = 16px · 5 = 20px · 6 = 24px · 8 = 32px · 10 = 40px
 */
export type SpacingStep = 0 | 0.5 | 1 | 1.5 | 2 | 3 | 4 | 5 | 6 | 8 | 10;

/** 视觉变体通用色板（各组件按官方收窄）。 */
export type Status = 'info' | 'success' | 'warning' | 'error';
