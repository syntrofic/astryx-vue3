// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Dialog/index.ts

/**
 * @file Dialog 模块导出
 * @position 对应官方 `src/Dialog/index.ts` 的组件/类型导出集合。
 */

/**
 * Extensible variant map for Dialog.
 *
 * Theme packages can add custom variants via TypeScript module augmentation:
 * @example
 * ```ts
 * declare module '@syntrofic/core/Dialog' {
 *   interface DialogVariantMap {
 *     fullscreen: true;
 *   }
 * }
 * ```
 */
import './dialog-extra.css';

export type {DialogVariantMap} from './Dialog.types';

export {default as Dialog} from './Dialog.vue';
export {default as DialogHeader} from './DialogHeader.vue';

export type {
  DialogContent,
  DialogContextValue,
  DialogPosition,
  DialogProps,
  DialogPurpose,
  DialogVariant,
  DialogHeaderProps,
} from './Dialog.types';

export {useImperativeDialog, type ImperativeDialogReturn} from './useImperativeDialog';
