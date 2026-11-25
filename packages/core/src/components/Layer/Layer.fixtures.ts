// Copyright (c) Meta Platforms, Inc. and affiliates.
// Layer fixtures：parity-dom 无法比较（官方 Layer 是 hook，不是 React 组件）。
// 这里的 fixtures 用于 SSR 冒烟 / 变体测试与文档示例；字段契约与 docs/02 §7 一致。

/**
 * @file Layer.fixtures.ts
 * @output Layer 的 fixtures（props 可 JSON 序列化；slots 用文本简写）
 * @position 测试输入；parity-dom 对 Layer 标注 n/a（官方无同名 React 组件）。
 */

export interface LayerFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, string>;
}

export const fixtures: readonly LayerFixture[] = [
  {
    name: 'context-closed',
    props: {},
    slots: {default: 'Layer content'},
  },
  {
    name: 'context-below',
    props: {placement: 'below'},
    slots: {default: 'Layer content'},
  },
  {
    name: 'context-start-aligned',
    props: {placement: 'start', alignment: 'start'},
    slots: {default: 'Layer content'},
  },
  {
    name: 'context-end-aligned',
    props: {placement: 'end', alignment: 'end'},
    slots: {default: 'Layer content'},
  },
  {
    name: 'context-role-tooltip',
    props: {role: 'tooltip', ariaLabel: 'Help'},
    slots: {default: 'Helpful text'},
  },
  {
    name: 'context-light-dismiss',
    props: {lightDismiss: true},
    slots: {default: 'Light dismiss content'},
  },
  {
    name: 'fixed',
    props: {mode: 'fixed', x: 16, y: 32, open: true},
    slots: {default: 'Fixed layer content'},
  },
];
