// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Tokenizer.fixtures.ts
 * @output Tokenizer 的 parity:dom 输入
 * @position 覆盖默认 / 占位 / 尺寸 / 禁用 / 状态（attached+detached）/ 描述+必填 /
 *   隐藏标签 / 宽度 / token 列表 / 达到上限 / 表单隐藏 input / 折叠溢出。
 *
 * 有意排除（docs/parity/Tokenizer.md）：
 * - `onChange` / `renderItem` / `renderToken` / `startIcon` / `endContent`：
 *   函数或内容型，不可 JSON 序列化（单测覆盖）；
 * - `hasClear`：官方内嵌 InputClearButton（Button + Tooltip 惰性哨兵 + 悬空
 *   aria-describedby），Vue 无法无损对齐（同 Typeahead 的既有结论）；
 * - `disabledMessage` / `statusVariant='tooltip'`：Tooltip 子系统未移植；
 * - `presentation='bottom-sheet'`：SSR 为 trigger 字段，sheet 内容不渲染（打开后才挂载）。
 */

export interface TokenizerFixture {
  name: string;
  props: Record<string, unknown>;
}

/** SSR 关闭态不会调用 search/bootstrap，普通对象即可（同 Typeahead fixtures）。 */
const searchSource = {};

const design = {id: '1', label: 'Design'};
const engineering = {id: '2', label: 'Engineering'};
const research = {id: '3', label: 'Research'};

export const fixtures: readonly TokenizerFixture[] = [
  {name: 'default', props: {label: 'Tags', searchSource, value: []}},
  {
    name: 'placeholder',
    props: {label: 'Tags', searchSource, value: [], placeholder: 'Search tags'},
  },
  {name: 'size-sm', props: {label: 'Tags', searchSource, value: [], size: 'sm'}},
  {name: 'size-lg', props: {label: 'Tags', searchSource, value: [], size: 'lg'}},
  {
    name: 'disabled',
    props: {label: 'Tags', searchSource, value: [], isDisabled: true},
  },
  {
    name: 'status-error',
    props: {
      label: 'Tags',
      searchSource,
      value: [],
      status: {type: 'error', message: 'Pick at least one tag'},
    },
  },
  {
    name: 'status-warning-detached',
    props: {
      label: 'Tags',
      searchSource,
      value: [],
      status: {type: 'warning', message: 'Careful'},
      statusVariant: 'detached',
    },
  },
  {
    name: 'description-required',
    props: {
      label: 'Tags',
      searchSource,
      value: [],
      description: 'Pick tags to organise the item',
      isRequired: true,
    },
  },
  {
    name: 'description-optional',
    props: {
      label: 'Tags',
      searchSource,
      value: [],
      description: 'Pick tags',
      isOptional: true,
    },
  },
  {name: 'label-hidden', props: {label: 'Tags', searchSource, value: [], isLabelHidden: true}},
  {name: 'width-string', props: {label: 'Tags', searchSource, value: [], width: '320px'}},
  {
    name: 'tokens',
    props: {label: 'Tags', searchSource, value: [design, engineering]},
  },
  {
    name: 'tokens-size-sm',
    props: {label: 'Tags', searchSource, value: [design], size: 'sm'},
  },
  {
    name: 'tokens-size-lg',
    props: {label: 'Tags', searchSource, value: [design], size: 'lg'},
  },
  {
    name: 'tokens-disabled',
    props: {label: 'Tags', searchSource, value: [design], isDisabled: true},
  },
  {
    name: 'max-entries',
    props: {
      label: 'Tags',
      searchSource,
      value: [design, engineering],
      maxEntries: 2,
    },
  },
  {
    name: 'html-name',
    props: {label: 'Tags', searchSource, value: [design, engineering], htmlName: 'tags'},
  },
  {
    name: 'tokens-with-placeholder',
    props: {
      label: 'Tags',
      searchSource,
      value: [design],
      placeholder: 'Add a tag',
    },
  },
  {
    name: 'overflow-inline',
    props: {
      label: 'Tags',
      searchSource,
      value: [design, engineering, research],
      tokenOverflowBehavior: 'unfocusedInline',
    },
  },
  {
    name: 'caller-aria-labelledby',
    props: {
      label: 'Tags',
      searchSource,
      value: [],
      'aria-labelledby': 'external-label',
    },
  },
] as const;
