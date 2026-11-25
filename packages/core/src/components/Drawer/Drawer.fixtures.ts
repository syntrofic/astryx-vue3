// Copyright (c) Meta Platforms, Inc. and affiliates.
// Drawer fixtures：与官方 Drawer（React）共用；props 可 JSON 序列化。

/**
 * @file Drawer.fixtures.ts
 * @output Drawer 的 parity fixtures
 * @position parity-dom / SSR 冒烟输入。服务端渲染关闭态（与官方 isHydrating 一致）。
 */

export interface DrawerFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

const CONTENT = {
  tag: 'div',
  attrs: {class: 'content'},
  slots: {default: 'Drawer content'},
};

export const fixtures: readonly DrawerFixture[] = [
  {name: 'default', props: {isOpen: true, label: 'Details'}, slots: {default: CONTENT}},
  {name: 'closed', props: {isOpen: false, label: 'Details'}, slots: {default: CONTENT}},
  {name: 'side-start', props: {isOpen: true, label: 'Details', side: 'start'}, slots: {default: CONTENT}},
  {name: 'no-scrim', props: {isOpen: true, label: 'Details', hasScrim: false}, slots: {default: CONTENT}},
  {name: 'purpose-form', props: {isOpen: true, label: 'Details', purpose: 'form'}, slots: {default: CONTENT}},
  {
    name: 'purpose-required',
    props: {isOpen: true, label: 'Details', purpose: 'required'},
    slots: {default: CONTENT},
  },
  {name: 'width-string', props: {isOpen: true, label: 'Details', width: '50%'}, slots: {default: CONTENT}},
  {
    name: 'full-width-mobile',
    props: {isOpen: true, label: 'Details', experimental: {isFullWidthOnMobile: true}},
    slots: {default: CONTENT},
  },
  {name: 'padding-0', props: {isOpen: true, label: 'Details', padding: 0}, slots: {default: CONTENT}},
  {name: 'padding-2', props: {isOpen: true, label: 'Details', padding: 2}, slots: {default: CONTENT}},
  {
    name: 'className',
    props: {isOpen: true, label: 'Details', className: 'custom-drawer'},
    slots: {default: CONTENT},
  },
];
