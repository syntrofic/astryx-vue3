// Copyright (c) Meta Platforms, Inc. and affiliates.
// Banner parity fixtures（parity-dom 的输入；每个枚举值 + 每个条件分支至少一例）。

/**
 * @file Banner.fixtures.ts
 * @output Banner 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs Banner` 的输入。
 *
 * 覆盖：4 个内置 status + 未知 status 回落、title only / title+description /
 * description 空串（不渲染）、自定义 icon（字符串 ReactNode）/默认状态 icon、
 * card / section 容器、4 档 elevation、`collapsible={false}` + children 的常驻内容区、
 * `role="alert"`（role 与 aria-* 移到消息元素）、字符串 endContent、className/data-testid，
 * 以及内置控件（Button tooltip）的 SSR 注入分支：
 * - `is-dismissable`：关闭按钮输出 `aria-describedby`（指向悬空 layer id）+ `<template>` 哨兵；
 * - `collapsible-with-content`：开关按钮的 tooltip 与可访问名同为 "Expand"，只多一个哨兵；
 * - `collapsible-dismissable`：两个内置控件各带一个哨兵，关闭按钮另有 aria-describedby。
 *
 * tooltip 注入由 Button 统一提供（`components/Button` 的 tooltip 分支），Banner 只负责
 * 把官方文案传给内置 Button——这 3 条 fixture 是 w9-parity-ids 撤回项的回归锚点。
 */

import type {BannerContainer, BannerStatus} from './Banner.types';

/** 官方 BannerStatusMap 的 4 个内置状态。 */
export const BANNER_STATUSES: readonly BannerStatus[] = ['info', 'warning', 'error', 'success'];

export const BANNER_CONTAINERS: readonly BannerContainer[] = ['card', 'section'];

export const BANNER_ELEVATIONS = ['none', 'low', 'med', 'high'] as const;

export const fixtures = [
  ...BANNER_STATUSES.map(status => ({
    name: `status-${status}-title-only`,
    props: {status, title: 'New update'},
  })),
  {name: 'status-info-description', props: {status: 'info', title: 'Update', description: 'Details here'}},
  {name: 'status-error-description', props: {status: 'error', title: 'Oops', description: 'Try again'}},
  {name: 'unknown-status-fallback', props: {status: 'bogus', title: 'Title'}},
  {name: 'empty-description-not-rendered', props: {status: 'info', title: 'T', description: ''}},
  {name: 'custom-icon-string', props: {status: 'warning', title: 'Custom', icon: '⚠'}},
  {name: 'icon-and-end-content', props: {status: 'info', title: 'T', icon: '!', endContent: 'act'}},
  ...BANNER_CONTAINERS.map(container => ({
    name: `container-${container}-description`,
    props: {status: 'warning', title: 'Warn', description: 'Details', container},
  })),
  ...BANNER_ELEVATIONS.map(elevation => ({
    name: `elevation-${elevation}`,
    props: {status: 'info', title: 'Floating', elevation},
  })),
  {
    name: 'children-non-collapsible',
    props: {status: 'info', title: 'T', collapsible: false},
    slots: {default: 'body content'},
  },
  {
    name: 'children-section-non-collapsible',
    props: {status: 'success', title: 'Done', description: 'All good', container: 'section', collapsible: false},
    slots: {default: 'body content'},
  },
  {
    name: 'role-alert-moves-aria',
    props: {status: 'error', title: 'T', role: 'alert', 'aria-live': 'assertive'},
  },
  {
    name: 'role-alert-description',
    props: {status: 'error', title: 'Urgent', description: 'Act now', role: 'alert'},
  },
  {name: 'end-content-string', props: {status: 'info', title: 'T', endContent: 'act'}},
  {name: 'number-title', props: {status: 'info', title: 0}},
  // ---- 内置控件（Button tooltip）分支：w9-parity-ids 撤回后重新纳入 ----
  {
    name: 'is-dismissable',
    props: {status: 'info', title: 'Update', isDismissable: true},
  },
  {
    name: 'collapsible-with-content',
    props: {status: 'info', title: 'Update'},
    slots: {default: 'body content'},
  },
  {
    name: 'collapsible-dismissable',
    props: {status: 'info', title: 'Update', isDismissable: true},
    slots: {default: 'body content'},
  },
  {
    // 展开态：内容区渲染 → 内容 id 存在于两个 DOM，aria-controls 须指向它。
    name: 'collapsible-default-open',
    props: {status: 'warning', title: 'Open', collapsible: {defaultIsOpen: true}},
    slots: {default: 'body content'},
  },
  {
    // 非字符串 title → dismissName = dismiss = tooltip：关闭按钮无 aria-describedby，仍有一个哨兵。
    name: 'dismissable-non-string-title',
    props: {status: 'error', title: 0, isDismissable: true},
  },
  {
    name: 'meta-attrs',
    props: {status: 'info', title: 'Meta', 'data-testid': 'banner', className: 'consumer-class'},
  },
] as const;
