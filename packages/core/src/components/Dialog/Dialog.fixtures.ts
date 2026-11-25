// Copyright (c) Meta Platforms, Inc. and affiliates.
// Dialog fixtures：与官方 Dialog（React）共用；props 可 JSON 序列化。

/**
 * @file Dialog.fixtures.ts
 * @output Dialog 的 parity fixtures
 * @position parity-dom / SSR 冒烟输入。Dialog 在服务端渲染关闭态（与官方
 *   `useIsHydrating` 一致），结构仍完整；`isOpen` 只影响客户端行为。
 */

export interface DialogFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

const CONTENT = {
  tag: 'div',
  attrs: {class: 'content'},
  slots: {default: 'Dialog content'},
};

export const fixtures: readonly DialogFixture[] = [
  {name: 'default', props: {isOpen: true}, slots: {default: CONTENT}},
  {name: 'closed', props: {isOpen: false}, slots: {default: CONTENT}},
  {name: 'fullscreen', props: {isOpen: true, variant: 'fullscreen'}, slots: {default: CONTENT}},
  {name: 'purpose-form', props: {isOpen: true, purpose: 'form'}, slots: {default: CONTENT}},
  {name: 'purpose-required', props: {isOpen: true, purpose: 'required'}, slots: {default: CONTENT}},
  {
    name: 'width-string',
    props: {isOpen: true, width: '50%'},
    slots: {default: CONTENT},
  },
  {
    name: 'max-height',
    props: {isOpen: true, maxHeight: '500px'},
    slots: {default: CONTENT},
  },
  {
    name: 'position',
    props: {isOpen: true, position: {top: 10, start: '5%'}},
    slots: {default: CONTENT},
  },
  {
    name: 'position-block',
    props: {isOpen: true, position: {bottom: 24, end: 8}},
    slots: {default: CONTENT},
  },
  {name: 'padding-0', props: {isOpen: true, padding: 0}, slots: {default: CONTENT}},
  {name: 'padding-2', props: {isOpen: true, padding: 2}, slots: {default: CONTENT}},
  {name: 'padding-4', props: {isOpen: true, padding: 4}, slots: {default: CONTENT}},
  {
    name: 'aria-label',
    props: {isOpen: true, 'aria-label': 'Settings'},
    slots: {default: CONTENT},
  },
  {
    name: 'aria-labelledby',
    props: {isOpen: true, 'aria-labelledby': 'dialog-title', 'aria-describedby': 'dialog-desc'},
    slots: {default: CONTENT},
  },
  {
    name: 'className',
    props: {isOpen: true, className: 'custom-dialog'},
    slots: {default: CONTENT},
  },
  {
    name: 'inline',
    props: {isOpen: true, isInline: true},
    slots: {default: CONTENT},
  },
];
