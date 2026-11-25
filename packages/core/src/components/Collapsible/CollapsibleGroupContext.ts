// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Collapsible/CollapsibleGroupContext.tsx

/**
 * @file CollapsibleGroupContext.ts
 * @input Vue `InjectionKey`（官方 `createLayerScopedContext` / `createSharedContext`）
 * @output CollapsibleGroupContext / CollapsibleGroupPresentationContext 及其值类型、
 *   CollapsibleGroupDensity / CollapsibleChevronPosition
 * @position CollapsibleGroup 协调与呈现上下文的定义（组件目录内部使用）
 *
 * 官方用两种 context：
 * - `CollapsibleGroupContext`：协调开关状态（isOpen / toggle），供 useCollapsible 消费；
 * - `CollapsibleGroupPresentationContext`：行 chrome（hasDividers / density /
 *   chevronPosition），供 Collapsible 自己绘制分隔线（StyleX 没有子选择器，
 *   group 无法从外部给 item 加边框）。
 *
 * Vue 投影（ADR-5）：React context → `provide`/`inject` + `InjectionKey`。
 * 官方 context 是 layer-scoped（跨 Layer 边界自动复位）；Vue 版用普通 provide
 * 覆盖同一语义：Collapsible 在自身子树重新 provide null，使嵌套 collapsible 不继承
 * 行 chrome（与官方 `CollapsibleGroupPresentationContext value={null}` 一致）。
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import type {InjectionKey} from 'vue';

/**
 * Context value provided by CollapsibleGroup to coordinate collapsible children.
 */
export interface CollapsibleGroupContextValue {
  /** Check if a given value is currently open. */
  isOpen: (value: string) => boolean;
  /** Toggle the open state of a given value. */
  toggle: (value: string) => void;
}

/** Context for collapsible group coordination. */
export const CollapsibleGroupContext: InjectionKey<CollapsibleGroupContextValue | null> =
  Symbol('CollapsibleGroupContext');

/**
 * Row density for the items of a CollapsibleGroup, controlling trigger and
 * content block padding. Shares the repo-wide density vocabulary.
 */
export type CollapsibleGroupDensity = 'compact' | 'balanced' | 'spacious';

/**
 * Logical position of Collapsible's disclosure chevron.
 *
 * `end` is the default trailing indicator: down when collapsed, up when
 * expanded. `start` is the leading disclosure pattern: inward toward content
 * when collapsed (mirrored under RTL), down when expanded.
 */
export type CollapsibleChevronPosition = 'start' | 'end';

/**
 * Presentation value provided by CollapsibleGroup so each Collapsible can
 * draw its own group chrome.
 */
export interface CollapsibleGroupPresentationValue {
  /** Whether the group's items draw hairline dividers between one another. */
  hasDividers: boolean;
  /** Resolved row density, or null to keep the default (unpadded) look. */
  density: CollapsibleGroupDensity | null;
  /** Chevron position for the group's direct items, or null. */
  chevronPosition: CollapsibleChevronPosition | null;
}

/** Context for collapsible group presentation (dividers, density). */
export const CollapsibleGroupPresentationContext = createLayerScopedContext<CollapsibleGroupPresentationValue | null>(
  'CollapsibleGroupPresentationContext',
  1,
  null,
);
