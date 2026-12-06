// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Collapsible/{Collapsible,CollapsibleGroup,useCollapsible}.tsx

/**
 * @file Collapsible.types.ts
 * @input 官方 CollapsibleProps / CollapsibleGroupProps / useCollapsible 类型
 * @output 全部公共类型（props、hook 参数/返回值、density / chevronPosition 枚举）
 * @position Collapsible 模块（Collapsible + CollapsibleGroup + useCollapsible）
 *   的类型唯一来源；按 ADR-5「props 同名同类型」对齐官方 .d.ts，
 *   ReactNode props（trigger / children）额外允许 Vue 插槽形态。
 */

import type {ComputedRef, MaybeRefOrGetter} from 'vue';
import type {XStyle} from '../../utils';
import type {AnimatedLayout} from '../../motion/animatedLayout';
import type {
  CollapsibleChevronPosition,
  CollapsibleGroupDensity,
} from './CollapsibleGroupContext';

/**
 * 官方 `AnimatedLayout`（`useAnimatedLayout({containerRef})` 的句柄）。
 *
 * 已移植：`motion/animatedLayout.ts` 的核心子集（measureBefore / animate /
 * playLayoutChange / holdLayoutExit / releaseLayoutExit /
 * applyLayoutChangeTransition）与 `composables/useAnimatedLayout.ts`。
 * 不传 handle 时与官方一致：内容立即出现/消失，没有任何动画。
 */
export type {AnimatedLayout};

/**
 * Configuration for collapsible behavior.
 *
 * 供 `useCollapsible` 使用（官方 `CollapsibleConfig`）。与 Banner 内联的同名
 * 结构一致，但此处是 Collapsible 模块公开导出的那一个。
 */
export interface CollapsibleConfig {
  /** Default open state for uncontrolled usage. @default true */
  defaultIsOpen?: boolean;
  /** Controlled open state. */
  isOpen?: boolean;
  /** Callback when open state changes. */
  onOpenChange?: (isOpen: boolean) => void;
}

/** `useCollapsible` 的入参（官方 `UseCollapsibleOptions`）。 */
export interface UseCollapsibleOptions {
  /**
   * Whether the component is collapsible.
   * - `true` — self-managed, starts open
   * - `{ defaultIsOpen: false }` — self-managed, starts collapsed
   * - `{ isOpen, onOpenChange }` — controlled externally
   */
  isCollapsible?: MaybeRefOrGetter<boolean | CollapsibleConfig | undefined>;
  /**
   * Unique identifier within a CollapsibleGroup.
   * When present and inside a group, defers state to the group.
   */
  value?: MaybeRefOrGetter<string | undefined>;
}

/** `useCollapsible` 的返回值（官方 `UseCollapsibleReturn`）。 */
export interface UseCollapsibleReturn {
  /** Whether collapsible behavior is enabled. */
  isEnabled: boolean;
  /** Whether the content is currently open/expanded（Vue：只读 computed）。 */
  isOpen: ComputedRef<boolean>;
  /** Toggle the open/closed state. */
  toggle: () => void;
  /**
   * Set the open state, for a region whose own close control reports
   * `false`, such as a Drawer's `onOpenChange`.
   */
  setIsOpen: (next: boolean) => void;
  /**
   * Spread on a separate button that opens the region, so it says whether
   * the region is open and points at it（Vue：getter，渲染时读取即响应）。
   */
  readonly triggerProps: CollapsibleTriggerProps;
  /**
   * Spread on the element the trigger opens. The hook writes no hiding: that
   * element decides how it hides.
   */
  readonly regionProps: CollapsibleRegionProps;
}

/**
 * Props for a separate button that opens and closes the region. While the
 * hook isn't collapsible, they carry only the pointer: the button gives no
 * open state and no click.
 */
export interface CollapsibleTriggerProps {
  /** Toggles the region. Absent while the hook isn't collapsible. */
  onClick?: () => void;
  /** Whether the region is open. Absent while the hook isn't collapsible. */
  'aria-expanded'?: boolean;
  /** The region's id, from `regionProps`. */
  'aria-controls': string;
}

/** Props for the element the trigger opens. */
export interface CollapsibleRegionProps {
  /** The id the trigger's `aria-controls` names. */
  id: string;
}

/**
 * Collapsible 的公共 props（官方 `CollapsibleProps`）。
 *
 * Vue 映射：`trigger` / `children` 是 ReactNode → 同名插槽（`trigger` 默认插槽），
 * 同时保留标量 prop 形态（`trigger: string | number`），插槽优先。
 */
export interface CollapsibleProps {
  'data-testid'?: string;
  /** Additional class on the collapsible container. */
  className?: string;

  /** 触发器内容（官方 `trigger: ReactNode`）。也可用 `trigger` 插槽。 */
  trigger?: string | number;
  /**
   * Default open state for standalone uncontrolled usage. Ignored when `value`
   * binds this item to a surrounding CollapsibleGroup.
   * @default true
   */
  defaultIsOpen?: boolean;
  /**
   * Controlled open state for standalone usage. Ignored when `value` binds this
   * item to a surrounding CollapsibleGroup.
   */
  isOpen?: boolean;
  /**
   * Whether the collapsible is disabled. A disabled item can't be toggled —
   * its trigger is non-interactive and dimmed. Follows the system-wide disabled
   * convention (`aria-disabled`, never native `disabled`).
   * @default false
   */
  isDisabled?: boolean;
  /**
   * Callback when standalone open state changes (Vue 同时提供 `@open-change` 事件).
   * A surrounding CollapsibleGroup owns grouped state and calls its `onChange`
   * instead.
   */
  onOpenChange?: (isOpen: boolean) => void;
  /**
   * The handle from `useAnimatedLayout({containerRef})`（TEMP-PENDING：未移植，
   * 接受但不驱动布局动画）。
   */
  animatedLayout?: AnimatedLayout;
  /**
   * Logical position of the disclosure chevron.
   * @default 'end'
   */
  chevronPosition?: CollapsibleChevronPosition;
  /**
   * Unique identifier for this collapsible within a CollapsibleGroup.
   */
  value?: string;
  /** 布局覆写样式（ADR-5：合并到根元素内联样式）。 */
  xstyle?: XStyle;
}

/** CollapsibleGroup 的公共 props（官方 `CollapsibleGroupProps`）。 */
export interface CollapsibleGroupProps {
  /** Additional class on the divider wrapper when rendered. */
  className?: string;

  /**
   * Whether only one item can be open at a time, or multiple.
   * @default 'single'
   */
  type?: 'single' | 'multiple';
  /**
   * Default open item(s) — uncontrolled mode.
   * Use a string for single mode, string[] for multiple mode.
   */
  defaultValue?: string | string[];
  /**
   * Controlled open item(s). When provided, the group is fully controlled
   * externally. Vue 事件：`@change`。
   */
  value?: string | string[];
  /**
   * Callback when the open item(s) change（Vue 同时提供 `@change` 事件）。
   */
  onChange?: (value: string | string[]) => void;
  /**
   * Whether to draw hairline dividers between the group's items.
   * @default false
   */
  hasDividers?: boolean;
  /**
   * Row density controlling trigger and content block padding.
   * Defaults to 'balanced' when dividers are shown.
   */
  density?: CollapsibleGroupDensity;
  /**
   * Logical position of the items' disclosure chevrons.
   * @default 'end'
   */
  chevronPosition?: CollapsibleChevronPosition;
  /** 布局覆写样式（wrapper 模式才生效，官方同款）。 */
  xstyle?: XStyle;
}

export type {CollapsibleChevronPosition, CollapsibleGroupDensity};
