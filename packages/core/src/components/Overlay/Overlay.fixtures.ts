// Copyright (c) Meta Platforms, Inc. and affiliates.
// Overlay fixtures：与官方 Overlay（React）共用；props 可 JSON 序列化。

/**
 * @file Overlay.fixtures.ts
 * @output Overlay 的 parity fixtures
 * @position parity-dom / parity:css 输入。
 */

export interface OverlayFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

export const fixtures: readonly OverlayFixture[] = [
  {
    name: 'default',
    props: {content: 'Overlay content'},
    slots: {default: {tag: 'img', attrs: {src: '/hero.jpg', alt: 'hero'}}},
  },
  {
    name: 'hover',
    props: {showOn: 'hover', content: 'Quick view'},
    slots: {default: {tag: 'img', attrs: {src: '/hero.jpg', alt: 'hero'}}},
  },
  {
    name: 'focus',
    props: {showOn: 'focus', content: 'Focus content'},
    slots: {default: 'Media'},
  },
  {
    name: 'hover-or-focus',
    props: {showOn: 'hover-or-focus', content: 'Hint'},
    slots: {default: 'Media'},
  },
  {
    name: 'light-bottom-start',
    props: {content: 'Caption', scrim: 'light', position: 'bottom', align: 'start'},
    slots: {default: 'Media'},
  },
  {
    name: 'dark-top-center',
    props: {content: 'Caption', scrim: 'dark', position: 'top', align: 'center'},
    slots: {default: 'Media'},
  },
  {
    name: 'no-scrim-end',
    props: {content: 'Caption', scrim: false, position: 'fill', align: 'end'},
    slots: {default: 'Media'},
  },
  {
    name: 'controlled-closed',
    props: {content: 'Hidden', isOpen: false},
    slots: {default: 'Media'},
  },
  {
    name: 'controlled-open',
    props: {content: 'Shown', isOpen: true},
    slots: {default: 'Media'},
  },
];
