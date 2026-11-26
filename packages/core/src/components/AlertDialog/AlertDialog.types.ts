// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/AlertDialog/AlertDialog.tsx（364 行）
//           + index.ts（类型部分）

/**
 * @file AlertDialog.types.ts
 * @input 官方 AlertDialogProps
 * @output AlertDialog 公共 props（Vue 映射：@open-change / @action 回调 prop）
 * @position AlertDialog 类型面。
 */

import type {CSSProperties} from 'vue';
import type {VueRef} from '../../composables/useMergedRefs';
import type {ButtonVariant} from '../Button';
import type {XStyle} from '../../utils';

/** AlertDialog 的公共 props（官方 AlertDialogProps 的 Vue 映射）。 */
export interface AlertDialogProps {
  /** Whether the dialog is open. */
  isOpen: boolean;
  /**
   * Renders alert dialog content inline without modal behavior.
   * The inline path renders `role="group"` rather than `role="alertdialog"`.
   * @default false
   */
  isInline?: boolean;
  /**
   * Called with `false` when cancel is clicked or Escape is pressed.
   * （Vue 版同名 prop；`@open-change` 归一为同名 prop，两种写法都可用。）
   */
  onOpenChange?: (isOpen: boolean) => unknown;
  /** Dialog title. Linked to the dialog via `aria-labelledby`. */
  title: string;
  /** Consequence description. Linked to the dialog via `aria-describedby`. */
  description: string;
  /**
   * Label for the cancel button. Rendered as a ghost Button.
   * @default 'Cancel'
   */
  cancelLabel?: string;
  /** Label for the action button. */
  actionLabel: string;
  /**
   * Variant for the action button.
   * @default 'destructive'
   */
  actionVariant?: ButtonVariant;
  /** Whether the action button shows a loading spinner. */
  isActionLoading?: boolean;
  /**
   * Callback fired when the action button is clicked.
   * The dialog does NOT auto-close — call `onOpenChange(false)` when done.
   */
  onAction: () => unknown;
  /**
   * The width of the dialog. On a phone (compact window with a coarse primary
   * pointer) the default is 320 in every theme. A width set here wins there too.
   * @default 400
   */
  width?: number | string;
  /** Receives the native dialog element for the modal presentation. */
  elementRef?: VueRef<HTMLDialogElement>;
  /** 官方 xstyle（Dialog 根上合并）。 */
  xstyle?: XStyle;
  /** 官方 className。 */
  className?: string;
  /** 官方 style。 */
  style?: CSSProperties | string;
  /** DOM test identifier for the dialog root. */
  'data-testid'?: string;
}
