// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file SegmentedControl.fixtures.ts
 * @output parity:dom 输入（官方 SegmentedControl vs Vue，同一份 props）
 * @position 子元素用元素 schema（parity harness 只支持原生标签），因此用
 *   `<button role="radio">` 占位；真实 SegmentedControlItem 的 DOM 由单测 +
 *   手工 SSR 对照覆盖（Item 在 control 外渲染时官方会 throw，无法做独立 fixture）。
 */

export interface SegmentedControlFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

const segments = [
  {tag: 'button', attrs: {type: 'button', role: 'radio', 'aria-checked': 'true', tabindex: '0'}, slots: {default: 'Grid'}},
  {tag: 'button', attrs: {type: 'button', role: 'radio', 'aria-checked': 'false', tabindex: '-1'}, slots: {default: 'List'}},
  {tag: 'button', attrs: {type: 'button', role: 'radio', 'aria-checked': 'false', tabindex: '-1'}, slots: {default: 'Table'}},
];

export const fixtures: readonly SegmentedControlFixture[] = [
  {name: 'default', props: {value: 'grid', label: 'View mode'}, slots: {default: segments}},
  {
    name: 'size-sm',
    props: {value: 'grid', label: 'View mode', size: 'sm'},
    slots: {default: segments},
  },
  {
    name: 'size-md',
    props: {value: 'grid', label: 'View mode', size: 'md'},
    slots: {default: segments},
  },
  {
    name: 'size-lg',
    props: {value: 'grid', label: 'View mode', size: 'lg'},
    slots: {default: segments},
  },
  {
    name: 'layout-fill',
    props: {value: 'grid', label: 'View mode', layout: 'fill'},
    slots: {default: segments},
  },
  {
    name: 'layout-hug',
    props: {value: 'grid', label: 'View mode', layout: 'hug'},
    slots: {default: segments},
  },
  {
    name: 'disabled',
    props: {value: 'grid', label: 'View mode', isDisabled: true},
    slots: {default: segments},
  },
  {
    name: 'aria-describedby',
    props: {value: 'grid', label: 'View mode', 'aria-describedby': 'hint-id'},
    slots: {default: segments},
  },
  {
    name: 'caller-class',
    props: {value: 'grid', label: 'View mode', className: 'caller-class'},
    slots: {default: segments},
  },
];
