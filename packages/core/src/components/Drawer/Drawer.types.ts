// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Drawer/Drawer.tsx + DrawerHeader.tsx
//           + index.ts（类型部分）

/**
 * @file Drawer.types.ts
 * @input 官方 DrawerProps / DrawerHeaderProps
 * @output Drawer 家族公共类型（purpose 复用 Dialog 的 DialogPurpose，与官方一致）
 * @position Drawer / DrawerHeader 的公共类型面。
 */

import type {CSSProperties, VNodeChild} from 'vue';
import type {DialogPurpose} from '../Dialog';
import type {SpacingStep, XStyle} from '../../utils';

/** Drawer 的公共 props（官方 DrawerProps 的 Vue 映射）。 */
export interface DrawerProps {
  /** Whether the drawer is open. Fully controlled — pair with `onOpenChange`. */
  isOpen: boolean;
  /** Requests a change to the controlled open state. */
  onOpenChange?: (isOpen: boolean) => void;
  /**
   * Which edge the drawer slides from.
   * - `'end'` — inline-end edge (right in LTR) — the inspector convention
   * - `'start'` — inline-start edge (left in LTR)
   * @default 'end'
   */
  side?: 'start' | 'end';
  /**
   * Desktop width budget. A number is pixels; a string is any CSS length.
   * @default 400
   */
  width?: number | string;
  /**
   * Experimental options, outside the stable compatibility promise.
   * @experimental
   */
  experimental?: {
    /**
     * Cover the full viewport width on mobile (below 640px) instead of
     * preserving the default 56px reveal of the page behind.
     * @default false
     */
    isFullWidthOnMobile?: boolean;
  };
  /** Accessible label for the drawer (required). */
  label: string;
  /**
   * Whether to render a modal scrim behind the drawer.
   * @default true
   */
  hasScrim?: boolean;
  /**
   * Configures how the drawer enables dismissals, matching Dialog.
   * @default 'info'
   */
  purpose?: DialogPurpose;
  /**
   * Internal padding of the drawer content using the spacing scale, matching
   * Dialog. When omitted, uses the theme default for drawers
   * (`--astryx-drawer-padding`).
   */
  padding?: SpacingStep;
  /** 官方 xstyle。 */
  xstyle?: XStyle;
  /** 官方 className。 */
  className?: string;
  /** 官方 style。 */
  style?: CSSProperties | string;
  /** 透传 `data-testid`（官方显式读取并放到根元素）。 */
  'data-testid'?: string;
}

/**
 * DrawerHeader 的公共 props（官方 DrawerHeaderProps 的 Vue 映射）。
 * 与 DialogHeader 同 API，但不移动焦点、不命名 Drawer（Drawer 的 `label` 命名）。
 */
export interface DrawerHeaderProps {
  /** The title of the drawer, rendered as an h2. */
  title?: string | number | VNodeChild | null;
  /** Optional subtitle displayed below the title in smaller, secondary text. */
  subtitle?: string | number | VNodeChild | null;
  /** Called with `false` when the close button is clicked. */
  onOpenChange?: (isOpen: boolean) => unknown;
  /** Content to render before the title (e.g., a back button). */
  startContent?: string | number | VNodeChild | null;
  /** Content to render after the title, before the close button. */
  endContent?: string | number | VNodeChild | null;
  /** Overrides automatic end-slot compensation. */
  endContentEdgeCompensation?: 'inline' | 'block' | 'all';
  /** Adds a themed border at the bottom edge. */
  hasDivider?: boolean;
  /** 官方 xstyle。 */
  xstyle?: XStyle;
  /** 官方 className。 */
  className?: string;
  /** 官方 style。 */
  style?: CSSProperties | string;
}
