// Copyright (c) Meta Platforms, Inc. and affiliates.
// Icon 的 parity fixtures（docs/02 §7）：同一份 props 供 React 官方版与 Vue 版渲染比对。

/**
 * @file Icon.fixtures.ts
 * @output 覆盖每个枚举值（30 个语义图标名、4 个 size、20 个 color）与每个条件分支
 * @position parity-dom 的输入；props 必须可 JSON 序列化。
 *
 * 说明：
 * - 官方 React 侧未注册主题，解析到 `defaultIcons` 内置兜底图标 → 与 Vue 版一致；
 *   Theme/lucide 图标数据由 Icon.test.ts 与 docs/parity/Icon.md 单独核对（逐属性对照官方 SSR）。
 * - 组件模式（icon 传 SVG 组件）无法 JSON 序列化，不在 parity fixtures 内，由单元测试覆盖。
 */

import type {IconColor, IconSize} from './Icon.types';

/** 官方 30 个语义图标名（顺序与 globalIconRegistry.tsx 的 IconName 联合一致）。 */
export const ICON_NAMES = [
  'close',
  'chevronDown',
  'chevronLeft',
  'chevronRight',
  'chevronsLeft',
  'chevronsRight',
  'check',
  'success',
  'error',
  'warning',
  'info',
  'calendar',
  'clock',
  'externalLink',
  'menu',
  'moreHorizontal',
  'search',
  'upload',
  'arrowUp',
  'arrowDown',
  'arrowsUpDown',
  'funnel',
  'eyeSlash',
  'viewColumns',
  'copy',
  'checkDouble',
  'wrench',
  'stop',
  'microphone',
  'drag',
] as const;

/** 官方 IconSize.stylex.ts 的 4 个尺寸。 */
export const ICON_SIZE_VALUES: readonly IconSize[] = ['xsm', 'sm', 'md', 'lg'];

/** 官方 colorStyles 的 20 个颜色键。 */
export const ICON_COLOR_VALUES: readonly IconColor[] = [
  'primary',
  'secondary',
  'tertiary',
  'disabled',
  'accent',
  'info',
  'success',
  'error',
  'warning',
  'inherit',
  'blue',
  'red',
  'green',
  'gray',
  'cyan',
  'teal',
  'yellow',
  'orange',
  'pink',
  'purple',
];

export const fixtures = [
  // ---- 默认 ----
  {name: 'default', props: {icon: 'close'}},

  // ---- 每个语义图标名 ----
  ...ICON_NAMES.map((icon) => ({name: `icon-${icon}`, props: {icon}})),

  // ---- 每个 size ----
  ...ICON_SIZE_VALUES.map((size) => ({name: `size-${size}`, props: {icon: 'chevronDown', size}})),

  // ---- 每个 color ----
  ...ICON_COLOR_VALUES.map((color) => ({name: `color-${color}`, props: {icon: 'info', color}})),

  // ---- ARIA 分支 ----
  {name: 'label-meaningful', props: {icon: 'success', label: 'Completed'}},
  {name: 'label-empty-is-decorative', props: {icon: 'success', label: ''}},
  {name: 'consumer-aria-hidden-override', props: {icon: 'check', 'aria-hidden': 'false'}},
  {name: 'consumer-role-override', props: {icon: 'search', label: 'Search', role: 'presentation'}},

  // ---- 变体请求（绝不写入 DOM：官方 variant 只影响函数条目图稿） ----
  {name: 'variant-request', props: {icon: 'info', variant: 'filled'}},

  // ---- namespaced 键（内置兜底里有 numberInput:stepperDown） ----
  {name: 'namespaced-builtin', props: {icon: 'numberInput:stepperDown'}},
  {name: 'namespaced-unregistered', props: {icon: 'richtext:bold'}},

  // ---- 未知语义名（官方解析为 null → 不渲染） ----
  {name: 'unknown-name', props: {icon: 'doesNotExist'}},

  // ---- 尺寸 + 颜色 + label 组合 ----
  {name: 'combo', props: {icon: 'warning', size: 'lg', color: 'warning', label: 'Warning'}},

  // ---- 其余 props 透传 ----
  {name: 'data-testid', props: {icon: 'copy', 'data-testid': 'copy-icon'}},
  {name: 'className-style', props: {icon: 'menu', className: 'my-icon', style: {opacity: 0.5}}},
];
