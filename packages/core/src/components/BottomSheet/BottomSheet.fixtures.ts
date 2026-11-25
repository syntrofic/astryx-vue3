// Copyright (c) Meta Platforms, Inc. and affiliates.
// BottomSheet fixtures：与官方 BottomSheet（React）共用；props 可 JSON 序列化。

/**
 * @file BottomSheet.fixtures.ts
 * @output BottomSheet 的 parity fixtures
 * @position parity-dom / SSR 冒烟输入。服务端渲染关闭态（与官方 isHydrating 一致）；
 *   面板结构始终渲染（state=hidden 只影响交互样式类）。
 */

export interface BottomSheetFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

const CONTENT = {
  tag: 'div',
  attrs: {class: 'content'},
  slots: {default: 'Sheet content'},
};

export const fixtures: readonly BottomSheetFixture[] = [
  {name: 'default', props: {isOpen: true, label: 'Options'}, slots: {default: CONTENT}},
  {name: 'closed', props: {isOpen: false, label: 'Options'}, slots: {default: CONTENT}},
  {name: 'hug', props: {isOpen: true, label: 'Options', height: 'hug'}, slots: {default: CONTENT}},
  {name: 'tall', props: {isOpen: true, label: 'Options', height: 'tall'}, slots: {default: CONTENT}},
  {
    name: 'height-number',
    props: {isOpen: true, label: 'Options', height: 420},
    slots: {default: CONTENT},
  },
  {
    name: 'snap-points',
    props: {isOpen: true, label: 'Options', snapPoints: [0.5, '320px', '50%']},
    slots: {default: CONTENT},
  },
  {name: 'no-scrim', props: {isOpen: true, label: 'Options', hasScrim: false}, slots: {default: CONTENT}},
  {
    name: 'purpose-form',
    props: {isOpen: true, label: 'Options', purpose: 'form'},
    slots: {default: CONTENT},
  },
  {
    name: 'purpose-required',
    props: {isOpen: true, label: 'Options', purpose: 'required'},
    slots: {default: CONTENT},
  },
  {name: 'padding-0', props: {isOpen: true, label: 'Options', padding: 0}, slots: {default: CONTENT}},
  {name: 'padding-2', props: {isOpen: true, label: 'Options', padding: 2}, slots: {default: CONTENT}},
  {
    name: 'className',
    props: {isOpen: true, label: 'Options', className: 'custom-sheet'},
    slots: {default: CONTENT},
  },
];
