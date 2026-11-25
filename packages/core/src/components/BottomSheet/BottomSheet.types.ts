// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/BottomSheet/BottomSheet.tsx
//           + BottomSheetPanel.tsx + BottomSheetSwitcher.tsx（类型部分）

/**
 * @file BottomSheet.types.ts
 * @input 官方 BottomSheetProps / BottomSheetSharedProps / BottomSheetSwitcherProps
 * @output BottomSheet 家族公共类型
 * @position BottomSheet / BottomSheetSwitcher 的类型面。
 */

import type {CSSProperties, Ref, VNodeChild} from 'vue';
import type {DialogPurpose} from '../Dialog';
import type {SpacingStep, XStyle} from '../../utils';

/**
 * A height the sheet can rest at, expressed as the sheet's VISIBLE height:
 * - a number in `(0, 1]` — a fraction of the viewport;
 * - a `'<n>%'` string — the same in CSS;
 * - a `'<n>px'` string — an absolute height.
 */
export type BottomSheetSnapPoint = number | string;

/** 命名高度预算（官方 HEIGHT_BUDGETS）。 */
export type BottomSheetHeight = 'hug' | 'capped' | 'tall';

/** BottomSheet 共享 props（官方 BottomSheetSharedProps）。 */
export interface BottomSheetSharedProps {
  /** Accessible label for the sheet. */
  label: string;
  /**
   * Internal padding of the sheet content using the spacing scale, matching
   * Dialog. When omitted, uses the theme default for bottom sheets.
   */
  padding?: SpacingStep;
  /** Height budget or custom CSS length. @default 'capped' */
  height?: BottomSheetHeight | number | string;
  /** Extra heights the sheet can rest at when dragged. */
  snapPoints?: ReadonlyArray<BottomSheetSnapPoint>;
  /**
   * Configures implicit dismissal behavior, matching Dialog.
   * @default 'info'
   */
  purpose?: DialogPurpose;
  /** 官方 xstyle（落在 panel 根元素上）。 */
  xstyle?: XStyle;
  /** 官方 className（落在 panel 根元素上）。 */
  className?: string;
  /** 官方 style（落在 panel 根元素上）。 */
  style?: CSSProperties | string;
}

/** 独立 BottomSheet（`isOpen` + `onOpenChange`）。 */
export interface StandaloneBottomSheetProps extends BottomSheetSharedProps {
  isOpen: boolean;
  /** 官方 onOpenChange；Vue 版同时提供 `@open-change`（emit 同名事件）。 */
  onOpenChange: (isOpen: boolean) => void;
  /** @default true */
  hasScrim?: boolean;
  /** Element that receives focus after the sheet closes. */
  finalFocusRef?: HTMLElement | Readonly<Ref<HTMLElement | null>> | {readonly current: HTMLElement | null} | null;
  /** 仅在 BottomSheetSwitcher 内使用；独立模式忽略。 */
  sheetId?: undefined;
}

/** BottomSheetSwitcher 内的 step（官方 SwitcherBottomSheetProps，已废弃但保留）。 */
export interface SwitcherBottomSheetProps extends BottomSheetSharedProps {
  /**
   * @deprecated `BottomSheetSwitcher` is deprecated; give each step its own
   * standalone sheet with `isOpen` instead.
   */
  sheetId: string;
  isOpen?: never;
  onOpenChange?: never;
  hasScrim?: never;
}

/** 官方 BottomSheetProps 的联合类型。 */
export type BottomSheetProps = StandaloneBottomSheetProps | SwitcherBottomSheetProps;

/** The Vue component accepts v-model listeners for a standalone sheet. */
export type BottomSheetRuntimeProps =
  | (Omit<StandaloneBottomSheetProps, 'isOpen' | 'onOpenChange'> & Partial<Pick<StandaloneBottomSheetProps, 'isOpen' | 'onOpenChange'>>)
  | SwitcherBottomSheetProps;

/** BottomSheetSwitcher 的公共 props（官方 BottomSheetSwitcherProps）。 */
export interface BottomSheetSwitcherProps {
  /** Native dialog hosting the active, exiting, or most recently presented step. */
  dialogRef?:
    | Ref<HTMLDialogElement | null>
    | {current: HTMLDialogElement | null}
    | ((dialog: HTMLDialogElement | null) => void | (() => void));
  /**
   * ID of the interactive BottomSheet, or null when the flow should close.
   * Must match a nested BottomSheet's `sheetId`.
   */
  activeSheet: string | null;
  /** Called with null when the active sheet requests dismissal. */
  onActiveSheetChange?: (sheetId: string | null) => void;
  /** Whether each sheet dialog opens modally with a native ::backdrop. @default true */
  hasScrim?: boolean;
  /** BottomSheets identified by unique `sheetId` values. */
  children?: VNodeChild;
  /** 官方 xstyle（应用到每个 step 的 dialog）。 */
  xstyle?: XStyle;
  /** 官方 className（应用到每个 step 的 dialog）。 */
  className?: string;
  /** 官方 style（应用到每个 step 的 dialog）。 */
  style?: CSSProperties | string;
  /** 原生 cancel 事件回调（官方 onCancel）。 */
  onCancel?: (event: Event) => void;
}
