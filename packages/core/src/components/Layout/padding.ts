// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layout/padding.stylex.ts（数值 → 类名辅助）

/**
 * @file padding.ts
 * @output 共享 Layout padding 模块的类名工具：spacing step → 内部 CSS 类名
 * @position 共享模块（Layout/）；由 Stack / Center 及后续布局组件使用。
 *
 * 官方把 spacing step 编译成 StyleX 原子类（每个 step 一个类）；Vue 版没有
 * StyleX 编译器，所以在本目录 `layout.css` 中以同语义的可读类名提供，
 * 组件只负责按「解析后的每边 step」拼类名。
 */

import type {SpacingStep} from '../../utils';

/** 官方间距刻度（逐项对照 `utils/types.ts` 的 `SpacingStep`）。 */
export const SPACING_STEPS = [
  0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10,
] as const satisfies readonly SpacingStep[];

/** 内部类名前缀。官方无对应类名，属于实现细节（见 README）。 */
export const LAYOUT_CLASS_PREFIX = 'astryx-layout__';

/**
 * spacing step → 类名后缀：`0.5` → `'0-5'`（与 `--spacing-0-5` 令牌后缀一致）。
 */
export function spacingStepSuffix(step: SpacingStep): string {
  return String(step).replace('.', '-');
}

/**
 * 通用类名构造：官方 `stylex.create({...})` 的 style 集合名 → 内部类名。
 *
 * `layoutStyleClass('padding-inline-start', 2)`
 * → `'astryx-layout__padding-inline-start-2'`
 */
export function layoutStyleClass(styleKey: string, step: SpacingStep): string {
  return `${LAYOUT_CLASS_PREFIX}${styleKey}-${spacingStepSuffix(step)}`;
}

/** 逻辑边（与官方 padding.stylex.ts 的四个 per-edge style 集合对应）。 */
export type PaddingEdge = 'inline-start' | 'inline-end' | 'block-start' | 'block-end';

const edgeStyleKey: Record<PaddingEdge, string> = {
  'inline-start': 'padding-inline-start',
  'inline-end': 'padding-inline-end',
  'block-start': 'padding-block-start',
  'block-end': 'padding-block-end',
};

/** 单边 padding 类名：`paddingEdgeClass('inline-start', 2)` → `astryx-layout__padding-inline-start-2`。 */
export function paddingEdgeClass(edge: PaddingEdge, step: SpacingStep): string {
  return layoutStyleClass(edgeStyleKey[edge], step);
}

/**
 * 把「解析后的每边 step」拼成类名列表（`null`/`undefined` 跳过）。
 *
 * 官方 Stack/Center 的 padding 解析规则（最具体优先，逐边）：
 * 边 prop → 轴 prop → `padding`。调用方先解析，再交给本函数。
 */
export function paddingClasses(
  edges: Partial<Record<PaddingEdge, SpacingStep | null | undefined>>,
): string {
  const classes: string[] = [];
  for (const edge of Object.keys(edgeStyleKey) as PaddingEdge[]) {
    const step = edges[edge];
    if (step == null) continue;
    classes.push(paddingEdgeClass(edge, step));
  }
  return classes.join(' ');
}
