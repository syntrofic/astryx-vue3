// Copyright (c) Meta Platforms, Inc. and affiliates.
// Popover fixtures：与官方 Popover（React）共用；props 可 JSON 序列化。

/**
 * @file Popover.fixtures.ts
 * @output Popover 的 parity fixtures
 * @position parity-dom / SSR 冒烟输入。关闭态 SSR 只输出触发器包裹 + marker。
 */

export interface PopoverFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

export const fixtures: readonly PopoverFixture[] = [
  {
    name: 'default',
    props: {content: 'Popover content', label: 'Popover'},
    slots: {default: {tag: 'button', attrs: {type: 'button'}, children: 'Open'}},
  },
  {
    name: 'below-start',
    props: {content: 'Content', label: 'Popover', placement: 'below', alignment: 'start'},
    slots: {default: {tag: 'button', attrs: {type: 'button'}, children: 'Open'}},
  },
  {
    name: 'above-end',
    props: {content: 'Content', label: 'Popover', placement: 'above', alignment: 'end'},
    slots: {default: {tag: 'button', attrs: {type: 'button'}, children: 'Open'}},
  },
  {
    name: 'role-none',
    props: {content: 'Menu', role: 'none'},
    slots: {default: {tag: 'button', attrs: {type: 'button'}, children: 'Open'}},
  },
  {
    name: 'no-light-dismiss',
    props: {content: 'Coachmark', hasLightDismiss: false, hasEscapeDismiss: false},
    slots: {default: {tag: 'button', attrs: {type: 'button'}, children: 'Open'}},
  },
  {
    name: 'flush-padding',
    props: {content: 'Rows', padding: 0, width: 240},
    slots: {default: {tag: 'button', attrs: {type: 'button'}, children: 'Open'}},
  },
  {
    name: 'controlled-closed',
    props: {content: 'Content', isOpen: false},
    slots: {default: {tag: 'button', attrs: {type: 'button'}, children: 'Open'}},
  },
];
