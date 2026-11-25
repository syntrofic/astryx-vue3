// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file ComplexSelector.fixtures.ts
 * @output ComplexSelector 的 parity:dom 输入
 * @position 覆盖 variant / size / status / disabled / loading / label 分支。
 *
 * 特例（已在 docs/parity/ComplexSelector.md 登记）：官方 `children` 是**必填
 * 渲染函数**（dev 下非函数直接抛错），JSON 无法表达；因此本 fixtures 含一个
 * 函数 prop（关闭态 SSR 不会渲染弹层内容，两侧输出仍可逐节点比较）。
 */

export interface ComplexSelectorFixture {
  name: string;
  props: Record<string, unknown>;
}

/** 关闭态 SSR 下不会被渲染的弹层内容（两侧都只输出惰性哨兵）。 */
const picker = () => 'picker';

export const fixtures: readonly ComplexSelectorFixture[] = [
  {name: 'default', props: {label: 'Size', value: 'md', children: picker}},
  {
    name: 'placeholder',
    props: {label: 'Size', value: null, placeholder: 'Choose', children: picker},
  },
  {
    name: 'trigger-label',
    props: {
      label: 'Size',
      value: 'md',
      triggerLabel: 'Medium',
      children: picker,
    },
  },
  {
    name: 'size-sm',
    props: {label: 'Size', value: 'md', size: 'sm', children: picker},
  },
  {
    name: 'size-lg',
    props: {label: 'Size', value: 'md', size: 'lg', children: picker},
  },
  {
    name: 'variant-secondary',
    props: {label: 'Size', value: 'md', variant: 'secondary', children: picker},
  },
  {
    name: 'variant-ghost',
    props: {label: 'Size', value: 'md', variant: 'ghost', size: 'sm', children: picker},
  },
  {
    name: 'status-error',
    props: {
      label: 'Size',
      value: 'md',
      status: {type: 'error', message: 'Choose a size'},
      children: picker,
    },
  },
  {
    name: 'status-warning-secondary',
    props: {
      label: 'Size',
      value: 'md',
      variant: 'secondary',
      status: {type: 'warning', message: 'Careful'},
      children: picker,
    },
  },
  {
    name: 'disabled',
    props: {label: 'Size', value: 'md', isDisabled: true, children: picker},
  },
  {
    name: 'loading',
    props: {label: 'Size', value: 'md', isLoading: true, children: picker},
  },
  {
    name: 'description-required',
    props: {
      label: 'Size',
      description: 'Pick the element size',
      isRequired: true,
      value: 'md',
      children: picker,
    },
  },
  {
    name: 'width-string',
    props: {label: 'Size', value: 'md', width: '320px', children: picker},
  },
];
