// Copyright (c) Meta Platforms, Inc. and affiliates.
// ToastViewport parity fixtures（视口 provider 的 SSR 结构）。

/**
 * @file ToastViewport.fixtures.ts
 * @output ToastViewport 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs ToastViewport` 的输入。
 *
 * SSR 下官方与 Vue 版都不挂载顶层视口（host 是客户端元素），因此可比较的是：
 * - children 先渲染；
 * - 顶层模式：仅输出空 outlet 占位（`display: contents`）；
 * - `isTopLayer={false}`：就地渲染视口元素（空视口 `display: none` + 定位类 +
 *   `data-astryx-layer-root` 标记）。
 *
 * 未覆盖（见 docs/parity/ToastViewport.md）：有 toast 时的堆栈、role=region、
 * popover 顶层、F6/焦点交接——只在客户端存在，由 Toast.test.ts 覆盖。
 */

export const fixtures = [
  {
    name: 'top-layer-default',
    props: {},
    slots: {default: 'App content'},
  },
  {
    name: 'top-layer-top-start',
    props: {position: 'topStart', maxVisible: 3},
    slots: {default: 'App content'},
  },
  {
    name: 'in-place-bottom-end',
    props: {isTopLayer: false},
    slots: {default: 'App content'},
  },
  {
    name: 'in-place-top-start',
    props: {position: 'topStart', isTopLayer: false},
    slots: {default: 'App content'},
  },
] as const;
