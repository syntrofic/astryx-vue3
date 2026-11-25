// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Toolbar.fixtures.ts
 * @output parity:dom 输入（官方 Toolbar vs Vue Toolbar，同一份 props）
 * @position parity harness 只把 default slot 传给 React 侧，因此 start / center /
 *   end 内容用 props（官方 startContent/centerContent/endContent）传纯文本，两侧
 *   渲染同一内容。覆盖 2-lane / 3-lane / size / gap / orientation / variant / dividers。
 */

export interface ToolbarFixture {
  name: string;
  props: Record<string, unknown>;
}

const START = 'Cut';
const CENTER = 'Mid';
const END = 'Settings';

export const fixtures: readonly ToolbarFixture[] = [
  {name: 'default', props: {label: 'Actions'}},
  {name: 'start-only', props: {label: 'Actions', startContent: START}},
  {name: 'end-only', props: {label: 'Actions', endContent: END}},
  {name: 'two-lane', props: {label: 'Actions', startContent: START, endContent: END}},
  {
    name: 'two-lane-sm',
    props: {label: 'Actions', size: 'sm', startContent: START, endContent: END},
  },
  {
    name: 'two-lane-lg',
    props: {label: 'Actions', size: 'lg', startContent: START, endContent: END},
  },
  {
    name: 'three-lane',
    props: {label: 'Actions', startContent: START, centerContent: CENTER, endContent: END},
  },
  {
    name: 'three-lane-sm',
    props: {label: 'Actions', size: 'sm', startContent: START, centerContent: CENTER, endContent: END},
  },
  {
    name: 'vertical',
    props: {label: 'Actions', orientation: 'vertical', startContent: START, endContent: END},
  },
  {
    name: 'vertical-three-lane',
    props: {label: 'Actions', orientation: 'vertical', startContent: START, centerContent: CENTER, endContent: END},
  },
  {
    name: 'gap-half',
    props: {label: 'Actions', gap: 0.5, startContent: START, endContent: END},
  },
  {
    name: 'gap-2',
    props: {label: 'Actions', gap: 2, startContent: START, endContent: END},
  },
  {
    name: 'dividers-bottom',
    props: {label: 'Actions', dividers: ['bottom'], startContent: START, endContent: END},
  },
  {
    name: 'variant-section',
    props: {label: 'Actions', variant: 'section', startContent: START, endContent: END},
  },
  {
    name: 'caller-class',
    props: {label: 'Actions', className: 'caller-class', startContent: START, endContent: END},
  },
  {
    name: 'data-testid',
    props: {label: 'Actions', 'data-testid': 'toolbar', startContent: START, endContent: END},
  },
];
