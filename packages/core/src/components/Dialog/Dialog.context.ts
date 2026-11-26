// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Dialog/DialogContext.ts
//           + src/Layout/LayoutContainerContext.ts

/**
 * @file Dialog.context.ts
 * @output Dialog 的标题上下文及布局容器边界。
 * @position 在浮层重置继承的布局上下文后，为 Dialog 内容提供容器名。
 */

import {computed, defineComponent, inject, provide, type InjectionKey} from 'vue';
import {LayoutContainerContext, type LayoutContainer} from '../Layout';
import type {DialogContextValue} from './Dialog.types';

/** 官方 `DialogContext`。 */
export const DialogContext: InjectionKey<DialogContextValue> = Symbol(
  'AstryxDialogContext',
);

export function useDialogContext(): DialogContextValue | null {
  return inject(DialogContext, null);
}

export const DialogLayoutBoundary = defineComponent({
  name: 'AstryxDialogLayoutBoundary',
  setup(_props, {slots}) {
    provide(LayoutContainerContext, computed<LayoutContainer>(() => 'dialog'));
    return () => slots.default?.();
  },
});
