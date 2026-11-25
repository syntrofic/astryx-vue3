// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/AlertDialog/index.ts

/**
 * @file AlertDialog 模块导出
 * @position 对应官方 `src/AlertDialog/index.ts`：AlertDialog + AlertDialogProps。
 */

export {default as AlertDialog} from './AlertDialog.vue';
export type {AlertDialogProps} from './AlertDialog.types';

export {useImperativeAlertDialog, type ImperativeAlertDialogReturn} from './useImperativeAlertDialog';
