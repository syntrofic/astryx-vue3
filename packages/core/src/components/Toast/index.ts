// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Toast/index.ts

/**
 * @file Toast 模块导出
 * @input useToast、ToastViewport、Toast
 * @output 与官方 Toast/index.ts 对齐的公开 API + Vue 增补的 app 级插件
 * @position 组件入口；由 packages/core/src/index.ts 重新导出（Lead 统一生成）
 *
 * 官方导出集合：useToast / ToastViewport + ToastViewportProps / Toast + ToastProps /
 *   ToastType / ToastPosition / ToastCollisionBehavior / ToastDismissReason /
 *   ToastOptions / ToastDismissFn / ShowToastFn / ToastContentRenderProps /
 *   ToastContentRenderFn。
 *
 * Vue 增补：
 * - `createToastPlugin(options?)` / `ToastPlugin`：app 级 provide + 全局视口；
 * - `useToastContext` / `provideToastContext` / `TOAST_CONTEXT_KEY`：上下文接线
 *   （官方为内部 Layer/toastHost 模块，未从包入口导出）；
 * - `ToastContent`：ReactNode 的 Vue 投影类型。
 */

export {useToast, createToastPlugin, ToastPlugin} from './useToast';
export type {ToastHostOptions} from './useToast';

export {default as ToastViewport} from './ToastViewport.vue';
export {default as Toast} from './Toast.vue';

export {
  TOAST_CONTEXT_KEY,
  useToastContext,
  provideToastContext,
  createToastQueue,
  findToastNamesake,
} from './toastContext';
export type {ToastQueue} from './toastContext';

export type {
  ToastType,
  ToastPosition,
  ToastCollisionBehavior,
  ToastDismissReason,
  ToastOptions,
  ToastDismissFn,
  ShowToastFn,
  ToastContentRenderProps,
  ToastContentRenderFn,
  ToastContent,
  ToastProps,
  ToastViewportProps,
  ToastContextValue,
  ToastEntry,
} from './Toast.types';

import ToastViewport from './ToastViewport.vue';
import {registerToastHost} from '../Layer/toastHost';

registerToastHost(ToastViewport);
