// Copyright (c) Meta Platforms, Inc. and affiliates.
// Tooltip fixtures：与官方 Tooltip（React）共用；props 可 JSON 序列化。

/**
 * @file Tooltip.fixtures.ts
 * @output Tooltip 的 parity fixtures
 * @position parity-dom / SSR 冒烟输入。
 */

export interface TooltipFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

export const fixtures: readonly TooltipFixture[] = [
  {
    name: 'default-text',
    props: {content: 'Helpful tooltip text'},
    slots: {default: 'Hover me'},
  },
  {
    name: 'below',
    props: {content: 'Below text', placement: 'below'},
    slots: {default: 'Hover me'},
  },
  {
    name: 'start-aligned',
    props: {content: 'Start', placement: 'start', alignment: 'start'},
    slots: {default: 'Hover me'},
  },
  {
    name: 'end-aligned',
    props: {content: 'End', placement: 'end', alignment: 'end'},
    slots: {default: 'Hover me'},
  },
  {
    name: 'no-hover-indication',
    props: {content: 'Plain', hasHoverIndication: false},
    slots: {default: 'Hover me'},
  },
  {
    name: 'element-child',
    props: {content: 'Element tooltip'},
    slots: {default: {tag: 'button', attrs: {type: 'button'}, children: 'Action'}},
  },
  {
    name: 'delay-custom',
    props: {content: 'Slow', delay: 500, hideDelay: 100},
    slots: {default: 'Hover me'},
  },
];
