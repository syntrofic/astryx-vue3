// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Dialog/Dialog.tsx + DialogHeader.tsx
//           + index.ts（类型部分）

/**
 * @file Dialog.types.ts
 * @input 官方 DialogProps / DialogHeaderProps / DialogVariantMap / DialogPurpose /
 *   DialogPosition
 * @output Dialog 家族公共类型，与官方 .d.ts 逐条对齐
 * @position Dialog / AlertDialog / Drawer / BottomSheet 的公共类型来源
 *   （Drawer 复用 DialogPurpose，与官方 import 图一致）。
 */

import type {CSSProperties, VNodeChild} from 'vue';
import type {BaseProps} from '../../BaseProps';
import type {VueRef} from '../../composables/useMergedRefs';
import type {SpacingStep, XStyle} from '../../utils';

/**
 * Extensible variant map for Dialog.
 *
 * Theme packages can add custom variants via TypeScript module augmentation:
 * @example
 * ```ts
 * declare module '@syntrofic/core/Dialog' {
 *   interface DialogVariantMap {
 *     drawer: true;
 *   }
 * }
 * ```
 */
export interface DialogVariantMap {
  standard: true;
  fullscreen: true;
}

/** Dialog variant type。 */
export type DialogVariant = keyof DialogVariantMap;

/**
 * Dialog purpose type - controls dismissal behavior
 * - required: Mandatory flows (security, permissions) - disables all exit methods
 * - form: User forms/flows - prevents backdrop click, allows escape
 * - info: Informational flows - allows all exit methods
 */
export type DialogPurpose = 'required' | 'form' | 'info';

/** Block-axis offsets — always allowed, independent of inline direction. */
export interface DialogBlockPosition {
  top?: number | string;
  bottom?: number | string;
}

/**
 * Static position for a dialog. The inline axis is logical XOR physical — the
 * type forbids mixing the two, so a single dialog can't be positioned both ways:
 * - Logical `start`/`end` map to `inset-inline-*` and mirror under RTL (preferred).
 * - Block-axis `top`/`bottom` may be combined with either.
 */
export interface DialogPosition extends DialogBlockPosition {
  /** Logical inline-start offset (`inset-inline-start`); mirrors under RTL. */
  start?: number | string;
  /** Logical inline-end offset (`inset-inline-end`); mirrors under RTL. */
  end?: number | string;
}

/**
 * 内容型 prop（官方 ReactNode）的 Vue 形态：字符串 / 数字 / VNode。
 * 官方 `title: ReactNode` 在 Vue 版同时接受 prop（可序列化，fixtures 用）与
 * 同名插槽（富内容）。
 */
export type DialogContent = string | number | VNodeChild | null | undefined;

/**
 * Dialog 的公共 props（官方 DialogProps 的 Vue 映射）。
 *
 * - `children` 接受 Vue 节点，默认插槽优先；
 * - `onOpenChange`（官方回调）→ `@open-change` 事件（同时提供
 *   `update:isOpen`，支持 `v-model:is-open`）；
 * - `elementRef` 与模板 ref 的 `el` 均指向原生 `<dialog>`；
 * - 其余原生属性（`aria-*` / `data-*` / `id` / 事件）走 attrs 透传。
 */
export interface DialogProps extends /* @vue-ignore */ BaseProps<HTMLDialogElement> {
  /** Receives the native dialog in modal mode. */
  elementRef?: VueRef<HTMLDialogElement>;
  children?: VNodeChild;
  /** Whether the dialog is open. */
  isOpen: boolean;
  /**
   * Renders dialog content inline without the `<dialog>` element, backdrop,
   * modal behavior, or dialog-managed autofocus. Intended for documentation
   * previews and showcases only.
   * @default false
   */
  isInline?: boolean;
  /**
   * The width of the dialog. Numbers are treated as pixels, strings are used
   * as-is. Ignored when variant is 'fullscreen'.
   * @default 400
   */
  width?: number | string;
  /**
   * The maximum height of the dialog. The actual height will be the height of
   * its content. Ignored when variant is 'fullscreen'.
   * @default '75dvh'
   */
  maxHeight?: number | string;
  /** Static position for the dialog on screen. Default: centered. */
  position?: Readonly<DialogPosition>;
  /**
   * The variant of the dialog.
   * @default 'standard'
   */
  variant?: DialogVariant;
  /**
   * Configures how the dialog enables dismissals.
   * - required: Disables all exit methods (for mandatory flows)
   * - form: Prevents backdrop click, allows Escape key
   * - info: Allows all exit methods (Escape and backdrop click)
   * @default 'info'
   */
  purpose?: DialogPurpose;
  /**
   * Internal padding of the dialog using the spacing scale.
   * When omitted, uses the theme default for dialogs (`--astryx-dialog-padding`).
   */
  padding?: SpacingStep;
  /** 官方 xstyle（普通 CSS 对象/数组，合并进根元素内联样式）。 */
  xstyle?: XStyle;
  /** 官方 className（合并到根元素 class）。 */
  className?: string;
  /** 官方 style（合并到根元素内联样式）。 */
  style?: CSSProperties | string;
  /** 透传 `data-testid`（官方显式读取并放到根元素）。 */
  'data-testid'?: string;
}

/**
 * DialogHeader 的公共 props（官方 DialogHeaderProps 的 Vue 映射）。
 *
 * `title` / `subtitle` / `startContent` / `endContent` 同时支持 prop（字符串，
 * fixtures 用）与插槽（富内容）。
 */
export interface DialogHeaderProps {
  /**
   * The title of the dialog. Rendered inside the dialog's focusable h2.
   * Receives focus when the dialog opens, and names the parent Dialog via
   * aria-labelledby unless the consumer passes an explicit name.
   */
  title?: DialogContent;
  /** Optional subtitle displayed below the title in smaller, secondary text. */
  subtitle?: DialogContent;
  /** Content to render before the title (e.g., a back button). */
  startContent?: DialogContent;
  /** Content to render after the title, before the close button. */
  endContent?: DialogContent;
  /**
   * Called with `false` when the close button is clicked.
   * If not provided, no close button will be rendered.
   *
   * 官方是回调 prop（`onOpenChange`）；Vue 版同名 prop 同时接受
   * `@open-change` 监听（Vue 会把 `onOpenChange` 归一为同名 prop）。
   */
  onOpenChange?: (isOpen: boolean) => unknown;
  /**
   * Overrides automatic end-slot compensation. When omitted, rendering the
   * close action applies block and logical inline-end compensation.
   */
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

/**
 * Dialog 内部上下文（官方 DialogContextValue）。
 * 供 DialogHeader 写入标题 id 与默认 aria-labelledby 的同步使用。
 */
export interface DialogContextValue {
  /** Whether the dialog is rendered inline for docs/showcases. */
  isInline: boolean;
  /** Id the DialogHeader title should render with. */
  titleId?: string;
  /**
   * Sets the dialog's default name from its header title: `true` when the
   * title mounts, `false` when it unmounts. With no argument, the dialog
   * looks for the title again.
   */
  syncDefaultName?: (isTitleMounted?: boolean) => void;
}
