// Copyright (c) Meta Platforms, Inc. and affiliates.
// Thumbnail parity fixtures（parity-dom 的输入；每个枚举值 + 每个条件分支至少一例）。

/**
 * @file Thumbnail.fixtures.ts
 * @output Thumbnail 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs Thumbnail` 的输入。
 *
 * 覆盖：图片成功（src+alt）、无 src 占位图、无 alt 的装饰性图片（role=presentation +
 * aria-hidden）、加载中无 src（Skeleton）、加载中且有 src（图片 + onMedia Spinner 遮罩）、
 * 禁用、label（Tooltip 包裹 + 可访问名 `label — alt`）、只有 alt / 只有 label 的命名回落、
 * data-testid/className 透传。
 *
 * 未覆盖（见 docs/parity/Thumbnail.md）：onClick（可交互 button 分支）与 onRemove
 * （删除按钮）是函数 prop，不可 JSON 序列化，由单测覆盖。
 */

export const fixtures = [
  {name: 'image-with-alt', props: {src: '/photo.jpg', alt: 'Vacation photo'}},
  {name: 'no-src-placeholder', props: {}},
  {name: 'no-alt-decorative', props: {src: '/decor.png'}},
  {name: 'loading-no-src', props: {isLoading: true}},
  {name: 'loading-with-src', props: {src: '/preview.png', alt: 'Preview', isLoading: true}},
  {name: 'disabled', props: {src: '/a.png', alt: 'A', isDisabled: true}},
  {
    name: 'label-and-alt',
    props: {src: '/a.png', alt: 'A', label: 'a.png'},
  },
  {name: 'label-only', props: {src: '/a.png', label: 'only-label.png'}},
  {name: 'alt-only', props: {src: '/a.png', alt: 'Alt only'}},
  {
    name: 'meta-attrs',
    props: {src: '/a.png', alt: 'A', 'data-testid': 'thumb', className: 'consumer-class'},
  },
] as const;
