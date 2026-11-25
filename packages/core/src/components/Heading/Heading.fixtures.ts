// Copyright (c) Meta Platforms, Inc. and affiliates.
// Heading 的 parity fixtures（docs/02 §7）。

/**
 * @file Heading.fixtures.ts
 * @output 覆盖 level 1–6、display type、weight、accessibilityLevel、颜色、截断分支
 * @position parity-dom 的输入；props 可 JSON 序列化，children 走 slots。
 */

export const fixtures = [
  // ---- 每个 level ----
  {name: 'level-1', props: {level: 1}, slots: {default: 'Page Title'}},
  {name: 'level-2', props: {level: 2}, slots: {default: 'Section'}},
  {name: 'level-3', props: {level: 3}, slots: {default: 'Subsection'}},
  {name: 'level-4', props: {level: 4}, slots: {default: 'Group'}},
  {name: 'level-5', props: {level: 5}, slots: {default: 'Minor'}},
  {name: 'level-6', props: {level: 6}, slots: {default: 'Smallest'}},

  // ---- display type ----
  {name: 'type-display-1', props: {level: 1, type: 'display-1'}, slots: {default: 'Hero Title'}},
  {name: 'type-display-2', props: {level: 2, type: 'display-2'}, slots: {default: '$1.2M Revenue'}},
  {name: 'type-display-3', props: {level: 3, type: 'display-3'}, slots: {default: 'Display 3'}},

  // ---- 字重 ----
  {name: 'weight-normal', props: {level: 2, weight: 'normal'}, slots: {default: 'Normal'}},
  {name: 'weight-medium', props: {level: 2, weight: 'medium'}, slots: {default: 'Medium'}},
  {name: 'weight-semibold', props: {level: 2, weight: 'semibold'}, slots: {default: 'Semibold'}},
  {name: 'weight-bold', props: {level: 2, weight: 'bold'}, slots: {default: 'Bold'}},

  // ---- aria-level：相同 / 不同 ----
  {name: 'accessibility-level-same', props: {level: 2, accessibilityLevel: 2}, slots: {default: 'Same'}},
  {name: 'accessibility-level-differs', props: {level: 2, accessibilityLevel: 3}, slots: {default: 'Sidebar'}},

  // ---- 颜色 ----
  {name: 'color-primary', props: {level: 2, color: 'primary'}, slots: {default: 'Primary'}},
  {name: 'color-secondary', props: {level: 2, color: 'secondary'}, slots: {default: 'Secondary'}},
  {name: 'color-disabled', props: {level: 2, color: 'disabled'}, slots: {default: 'Disabled'}},
  {name: 'color-placeholder', props: {level: 2, color: 'placeholder'}, slots: {default: 'Placeholder'}},
  {name: 'color-accent', props: {level: 2, color: 'accent'}, slots: {default: 'Accent'}},
  {name: 'color-inherit', props: {level: 2, color: 'inherit'}, slots: {default: 'Inherit'}},

  // ---- display / justify / textWrap ----
  {name: 'display-inline', props: {level: 2, display: 'inline'}, slots: {default: 'Inline'}},
  {name: 'justify-center', props: {level: 2, justify: 'center'}, slots: {default: 'Centered'}},
  {name: 'justify-end', props: {level: 2, justify: 'end'}, slots: {default: 'End'}},
  {name: 'text-wrap-balance', props: {level: 2, textWrap: 'balance'}, slots: {default: 'Balanced'}},
  {name: 'text-wrap-pretty', props: {level: 2, textWrap: 'pretty'}, slots: {default: 'Pretty'}},

  // ---- 截断分支 ----
  {name: 'max-lines-1', props: {level: 2, maxLines: 1}, slots: {default: 'A very long section title that is clamped'}},
  {name: 'max-lines-2', props: {level: 2, maxLines: 2}, slots: {default: 'A very long section title that is clamped after two lines'}},
  {name: 'max-lines-2-no-tooltip', props: {level: 2, maxLines: 2, hasTruncateTooltip: false}, slots: {default: 'No tooltip'}},
  {name: 'max-lines-2-tooltip-below', props: {level: 2, maxLines: 2, hasTruncateTooltip: 'below'}, slots: {default: 'Tooltip below'}},
  {name: 'max-lines-2-break-all', props: {level: 2, maxLines: 2, wordBreak: 'break-all'}, slots: {default: 'Break all'}},

  // ---- 装饰 / 光学对齐 ----
  {name: 'capsize', props: {level: 2, hasCapsize: true}, slots: {default: 'Capsize'}},
  {name: 'strikethrough', props: {level: 2, hasStrikethrough: true}, slots: {default: 'Struck'}},

  // ---- 组合 ----
  {name: 'display-1-weight-bold-accent', props: {level: 1, type: 'display-1', weight: 'bold', color: 'accent'}, slots: {default: 'Combo'}},
] as const;
