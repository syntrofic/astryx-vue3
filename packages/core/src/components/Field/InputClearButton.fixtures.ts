// Copyright (c) Meta Platforms, Inc. and affiliates.
// InputClearButton parity fixtures（与官方 React 共用；props 可 JSON 序列化）。

/**
 * @file InputClearButton.fixtures.ts
 * @output InputClearButton 的 parity:dom fixtures
 * @position 官方导出 `@astryxdesign/core/Field` 的 `InputClearButton`；
 *   覆盖默认 label 与 data-* 透传（官方 `pickDataAttributes`）。
 */

export interface InputClearButtonFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly InputClearButtonFixture[] = [
  {
    name: 'default',
    props: {label: 'Clear Search'},
  },
  {
    name: 'data-attributes',
    props: {label: 'Clear Event date', 'data-testid': 'clear-date'},
  },
  {
    name: 'icon-class-name',
    props: {label: 'Clear', iconClassName: 'caller-icon-class'},
  },
];
