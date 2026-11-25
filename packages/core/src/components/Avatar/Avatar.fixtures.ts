// Copyright (c) Meta Platforms, Inc. and affiliates.
// Avatar 的 parity fixtures（docs/02 §7）：同一份 props/slots 供 React 官方版与 Vue 版 SSR 比对。

/**
 * @file Avatar.fixtures.ts
 * @output 覆盖尺寸/形状/回退链/tooltip/元素切换/可访问名合成的 fixtures
 * @position parity-dom 的输入；props 可 JSON 序列化，`status` 用具名插槽元素 schema。
 *
 * 限制（与 fixtures schema 有关，不是实现偏差）：
 * - `onClick` / `as` 是函数/组件，无法 JSON 序列化 → 按钮分支与自定义链接组件在单测覆盖；
 *   （自定义 tooltip 字符串已纳入 fixture：`aria-describedby` 的悬空生成 id 由
 *   normalize.mjs 按出现顺序归一化为 `#ref-N`；tooltip 显隐属客户端行为，仍由单测覆盖）；
 * - `status` 是 ReactNode prop：parity harness 只把 fixtures.slots 传给 React 侧的
 *   default children（不支持具名插槽/节点 prop），因此状态点组合无法进入 L2，
 *   改在 Avatar.test.ts / AvatarStatusDot.test.ts 覆盖；真实可访问名合成
 *   （"Jane Doe, Online"）与状态点尺寸档位都有单测。
 */
export const fixtures = [
  // ---- 回退链 ----
  {name: 'default', props: {}},
  {name: 'name', props: {name: 'John Doe'}},
  {name: 'name-single-word', props: {name: 'Alice'}},
  {name: 'name-punctuation', props: {name: '—'}},
  {name: 'name-emoji', props: {name: '😀 John'}},
  {name: 'name-multiple-spaces', props: {name: '  Jane   Mary  Doe '}},
  {name: 'name-whitespace-only', props: {name: '   '}},
  {name: 'alt-only', props: {alt: 'Alt Name'}},
  {name: 'alt-and-name', props: {alt: 'Alt Name', name: 'John Doe'}},
  {name: 'src', props: {src: '/a.png', name: 'John Doe'}},
  {name: 'src-no-name', props: {src: '/a.png'}},
  {
    name: 'src-and-fallback-src',
    props: {src: '/a.png', fallbackSrc: '/b.png', name: 'John Doe'},
  },
  {name: 'fallback-src-only', props: {fallbackSrc: '/b.png'}},

  // ---- 每个命名尺寸 + 数值尺寸 ----
  {name: 'size-xsm', props: {name: 'A', size: 'xsm'}},
  {name: 'size-sm', props: {name: 'A', size: 'sm'}},
  {name: 'size-md', props: {name: 'A', size: 'md'}},
  {name: 'size-lg', props: {name: 'A', size: 'lg'}},
  {name: 'size-xl', props: {name: 'A', size: 'xl'}},
  {name: 'size-numeric-16', props: {name: 'A', size: 16}},
  {name: 'size-numeric-64', props: {name: 'A', size: 64}},
  {name: 'size-numeric-180', props: {name: 'A', size: 180}},

  // ---- 每个 shape（含默认值） ----
  {name: 'shape-circle', props: {name: 'A', shape: 'circle'}},
  {name: 'shape-rounded', props: {name: 'A', shape: 'rounded'}},
  {name: 'shape-square', props: {name: 'A', shape: 'square'}},

  // ---- tooltip 分支 ----
  {name: 'tooltip-false', props: {name: 'A', tooltip: false}},
  // 自定义 tooltip 字符串：根元素 aria-describedby 指向关闭态未渲染的 tooltip 层
  // （悬空生成 id），normalize.mjs 按出现顺序归一化为 #ref-N 后两侧可比。
  {name: 'tooltip-string', props: {name: 'A', tooltip: 'User profile'}},

  // ---- 元素切换：链接 ----
  {name: 'href', props: {name: 'John Doe', href: '/users/john'}},
  {
    name: 'href-target-rel',
    props: {
      name: 'John Doe',
      href: '/users/john',
      target: '_blank',
      rel: 'noopener',
    },
  },
  {name: 'href-with-alt', props: {alt: 'Alt Name', href: '/users/john'}},

  // ---- 调用方 attrs ----
  {name: 'data-testid', props: {name: 'A', 'data-testid': 'avatar'}},
  {
    name: 'consumer-aria',
    props: {
      name: 'A',
      role: 'button',
      'aria-hidden': 'false',
      'aria-describedby': 'ext',
    },
  },
] as const;
