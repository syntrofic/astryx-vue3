// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Dialog/DialogContext.ts
//           + src/Layout/LayoutContainerContext.ts

/**
 * @file Dialog.context.ts
 * @input Dialog 内部 provide；LayoutContainerContext 的容器名
 * @output DialogContext / useDialogContext / LayoutContainerContext /
 *   provideLayoutContainer / useLayoutContainer
 * @position Dialog 内部上下文；DialogHeader 与 Layout 系组件读取。
 *
 * Vue ↔ React 差异：官方用 React Context；Vue 用 provide/inject
 * （InjectionKey，同 ADR-5）。`LayoutContainerContext` 官方是 Layout 目录的
 * 公开内部上下文，Vue 版 Layout 组件尚未移植，这里提供最小同名语义，
 * 供 DialogHeader 产出官方 SSR 相同的 `data-container="dialog"`。
 */

import {inject, provide, type InjectionKey} from 'vue';
import type {DialogContextValue} from './Dialog.types';

/** 官方 `DialogContext`。 */
export const DialogContext: InjectionKey<DialogContextValue> = Symbol(
  'AstryxDialogContext',
);

/** 官方 `LayoutContainerContext`（值：容器组件名，如 'dialog'）。 */
export const LayoutContainerContext: InjectionKey<string> = Symbol(
  'AstryxLayoutContainerContext',
);

export function useDialogContext(): DialogContextValue | null {
  return inject(DialogContext, null);
}

export function useLayoutContainer(): string | undefined {
  return inject(LayoutContainerContext, undefined);
}

/** Dialog 内容边界：为子树提供 `dialog` 容器名（官方同名 provider）。 */
export function provideLayoutContainer(container: string): void {
  provide(LayoutContainerContext, container);
}
