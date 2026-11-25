// Copyright (c) Meta Platforms, Inc. and affiliates.
// HoverCard fixtures：与官方 HoverCard（React）共用；props 可 JSON 序列化。

/**
 * @file HoverCard.fixtures.ts
 * @output HoverCard 的 parity fixtures
 * @position parity-dom / SSR 冒烟输入。
 */

export interface HoverCardFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

export const fixtures: readonly HoverCardFixture[] = [
  {
    name: 'default-text',
    props: {content: 'Card content'},
    slots: {default: 'Edited 2 hours ago'},
  },
  {
    name: 'labelled-text',
    props: {content: 'Profile card', label: 'User profile'},
    slots: {default: 'Ada Lovelace'},
  },
  {
    name: 'below',
    props: {content: 'Below card', placement: 'below'},
    slots: {default: 'Hover me'},
  },
  {
    name: 'start-aligned',
    props: {content: 'Start', placement: 'start', alignment: 'start'},
    slots: {default: 'Hover me'},
  },
  {
    name: 'no-hover-indication',
    props: {content: 'Plain', hasHoverIndication: false},
    slots: {default: 'Hover me'},
  },
  {
    name: 'element-child',
    props: {content: 'Card content'},
    slots: {default: {tag: 'button', attrs: {type: 'button'}, children: 'Action'}},
  },
];
