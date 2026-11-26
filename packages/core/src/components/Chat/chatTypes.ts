// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/BaseProps.ts、src/utils/types.ts（子集）

/**
 * @file chatTypes.ts
 * @output ContentValue / ChatContent —— 官方 ReactNode props 的 Vue 投影
 * @position Chat 家族内部共享类型；组件目录私有。
 */

import type {Component, VNode, VNodeArrayChildren} from 'vue';
import type {XStyle} from '../../utils';

/**
 * 官方 `ReactNode` 内容型 prop 的 Vue 投影：文本/数字直接渲染；
 * 组件、VNode 和节点数组也可作为 prop 传入（内部用函数式渲染组件承接）；
 * 富内容优先用同名具名插槽。
 */
export type ChatContent = string | number | Component | VNode | VNodeArrayChildren | boolean | null | undefined;

/** 组件根元素可透传的 `xstyle`（ADR-5）。 */
export type {XStyle};
