// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Item.fixtures.ts
 * @output `fixtures` —— parity:dom 的输入（React 官方 Item / Vue 版共用同一份）
 * @position L2 一致性校验数据。约束：
 * - 内容全部走 props（可 JSON 序列化）：官方 Item 没有默认插槽/命名插槽
 *   （React children 被组件忽略），harness 的 slots 只对 default 生效，因此
 *   富内容（VNode/组件）分支由 Item.test.ts 覆盖；
 * - 覆盖每个枚举值（density / align / layout）、每个条件渲染分支
 *   （纯 span / 不可见 button / 不可见 anchor / 禁用 anchor / as 多态 /
 *   选中回退 aria-current / role 允许 aria-selected / first-line 槽 strut /
 *   截断单行与多行）。
 */

import type {ItemAlign, ItemDensity} from './Item.types';

export interface ItemFixture {
  name: string;
  props?: Record<string, unknown>;
}

const ALIGNS: readonly ItemAlign[] = ['center', 'start', 'first-line'];
const DENSITIES: readonly ItemDensity[] = ['compact', 'balanced', 'spacious'];

export const fixtures: readonly ItemFixture[] = [
  // ---- 默认分支：纯 span 内容，data-density/data-align 始终输出 ----
  {name: 'default', props: {label: 'Item label'}},
  {name: 'description', props: {label: 'Item label', description: 'Supporting text'}},

  // ---- density：每个枚举值一例 ----
  ...DENSITIES.map(density => ({
    name: `density-${density}`,
    props: {label: `${density} item`, density},
  })),

  // ---- align：每个枚举值一例（带 start/end 槽以覆盖 first-line strut） ----
  ...ALIGNS.map(align => ({
    name: `align-${align}`,
    props: {
      label: 'Item label',
      description: 'Supporting text',
      align,
      startContent: 'S',
      endContent: 'E',
    },
  })),

  // ---- startContent / endContent / marker ----
  {name: 'start-end', props: {label: 'L', startContent: 'S', endContent: 'E'}},
  {name: 'marker-start', props: {label: 'L', marker: '1.', startContent: 'S'}},
  {name: 'marker-only', props: {label: 'L', marker: '•'}},
  {
    name: 'end-only',
    props: {label: 'L', description: 'D', endContent: '2h ago'},
  },

  // ---- layout：stacked / inline ----
  {name: 'layout-stacked', props: {label: 'L', description: 'D', layout: 'stacked'}},
  {name: 'layout-inline', props: {label: 'L', description: 'D', layout: 'inline'}},
  // inline 无描述时官方不出 inline 布局（isInline = inline && 有描述）
  {name: 'layout-inline-no-description', props: {label: 'L', layout: 'inline'}},

  // ---- 截断：labelLines / descriptionLines ----
  {name: 'label-lines-1', props: {label: 'L', labelLines: 1}},
  {name: 'label-lines-2', props: {label: 'L', labelLines: 2}},
  {
    name: 'label-lines-3-with-description',
    props: {label: 'L', description: 'D', labelLines: 3},
  },
  {
    name: 'description-lines-1',
    props: {label: 'L', description: 'D', descriptionLines: 1},
  },
  {
    name: 'description-lines-2',
    props: {label: 'L', description: 'D', descriptionLines: 2},
  },
  {
    name: 'both-lines',
    props: {label: 'L', description: 'D', labelLines: 2, descriptionLines: 3},
  },

  // ---- 视觉状态：highlighted / selected / disabled ----
  {name: 'highlighted', props: {label: 'L', isHighlighted: true}},
  {name: 'selected-no-role', props: {label: 'L', isSelected: true}},
  {
    name: 'selected-role-option',
    props: {label: 'L', isSelected: true, role: 'option'},
  },
  // aria-selected 不合法的 role → 回退 aria-current
  {
    name: 'selected-role-listitem',
    props: {label: 'L', isSelected: true, role: 'listitem'},
  },
  {name: 'disabled', props: {label: 'L', isDisabled: true}},
  {
    name: 'disabled-role-menuitem',
    props: {label: 'L', isDisabled: true, role: 'menuitem'},
  },
  {
    name: 'disabled-with-content',
    props: {label: 'L', description: 'D', startContent: 'S', endContent: 'E', isDisabled: true},
  },

  // ---- 链接行：不可见 anchor 分支 ----
  {name: 'href', props: {label: 'L', href: '/settings'}},
  {name: 'href-target-blank', props: {label: 'L', href: '/settings', target: '_blank'}},
  {
    name: 'href-target-blank-rel',
    props: {
      label: 'L',
      href: 'https://example.com',
      target: '_blank',
      rel: 'external',
    },
  },
  {
    name: 'href-disabled',
    props: {label: 'L', href: '/settings', isDisabled: true},
  },
  {
    name: 'href-disabled-selected',
    props: {label: 'L', href: '/settings', isDisabled: true, isSelected: true},
  },

  // ---- 父级 role：onClick 直接落根元素、不渲染隐形 button ----
  {name: 'role-only', props: {label: 'L', role: 'menuitem'}},
  {name: 'role-listitem', props: {label: 'L', role: 'listitem'}},

  // ---- as 多态 ----
  {name: 'as-li', props: {label: 'L', as: 'li'}},
  {name: 'as-span', props: {label: 'L', as: 'span'}},
  {name: 'as-li-dividers', props: {label: 'L', description: 'D', as: 'li', density: 'compact'}},

  // ---- 调用方 attrs / style / aria ----
  {
    name: 'consumer-attrs',
    props: {
      label: 'L',
      className: 'consumer-item',
      'data-testid': 'item-x',
      id: 'item-id',
    },
  },
  {name: 'consumer-style', props: {label: 'L', style: {marginTop: '4px'}}},
  {
    name: 'consumer-aria-current',
    props: {label: 'L', 'aria-current': 'page'},
  },
  {name: 'consumer-aria-label', props: {label: 'L', 'aria-label': 'Row label'}},
  {
    name: 'consumer-vertical-align',
    props: {label: 'L', align: 'start', isHighlighted: true},
  },
];
