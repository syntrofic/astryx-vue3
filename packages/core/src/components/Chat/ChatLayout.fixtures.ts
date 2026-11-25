// Copyright (c) Meta Platforms, Inc. and affiliates.
// ChatLayout parity fixtures。

/**
 * @file ChatLayout.fixtures.ts
 * @output ChatLayout 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs ChatLayout` 的输入。
 *
 * 覆盖：默认 scrollButton（isVisible=false → inert）、scrollButton=null 隐藏、
 * 自定义 scrollButton（字符串）、emptyState（children 为空）、density 三档、
 * composer（字符串）。scrollRef / 自定义 composer 元素由单测覆盖。
 */

export const fixtures = [
  {
    name: 'default',
    props: {composer: 'Composer'},
    slots: {default: 'Messages'},
  },
  {
    name: 'empty-state',
    props: {composer: 'Composer', emptyState: 'Start a chat'},
  },
  {
    name: 'density-compact',
    props: {composer: 'Composer', density: 'compact'},
    slots: {default: 'Messages'},
  },
  {
    name: 'density-spacious',
    props: {composer: 'Composer', density: 'spacious'},
    slots: {default: 'Messages'},
  },
  {
    name: 'scroll-button-hidden',
    props: {composer: 'Composer', scrollButton: null},
    slots: {default: 'Messages'},
  },
  {
    name: 'scroll-button-custom',
    props: {composer: 'Composer', scrollButton: 'New messages'},
    slots: {default: 'Messages'},
  },
  {
    name: 'empty-children-no-empty-state',
    props: {composer: 'Composer'},
  },
  {
    name: 'meta-attrs',
    props: {composer: 'Composer', className: 'consumer-class', 'data-testid': 'layout'},
    slots: {default: 'Messages'},
  },
] as const;
