// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CommandPalette/CommandPaletteContext.ts
//           + src/CommandPalette/busyStartSettle.ts

/**
 * @file CommandPalette.context.ts
 * @input CommandPalette 根组件的内部状态 + 打开态输入框/条目
 * @output CommandPaletteContext / useCommandPaletteContext /
 *   CommandPaletteSurfaceContext（内部：是否 isInline 预览）/
 *   BusyStartSettleContext（内部：输入框登记 busy 播报 settle）
 * @position 组件目录内部上下文。官方 CommandPaletteContext 是公开上下文
 *   （index.ts 导出 useCommandPaletteContext），另两个是包内部 seam：
 *   - 官方 `DialogContext.isInline`（输入框禁用自动聚焦、条目跳过首次滚动）
 *     在 Vue 里由根组件用自有 context 提供，避免跨目录 import 私有文件；
 *   - 官方 `BusyStartSettleContext` 不是公开导出，Vue 版同样只在目录内使用。
 */

import {inject, type InjectionKey} from 'vue';
import {createSharedContext} from '../../utils/sharedContext';
import type {CommandPaletteContextValue} from './CommandPalette.types';

/** 官方 `CommandPaletteContext`。 */
export const CommandPaletteContext: InjectionKey<CommandPaletteContextValue | null> =
  createSharedContext<CommandPaletteContextValue | null>('CommandPaletteContext', 1, null).key;

/**
 * 访问命令面板上下文。
 * 在 CommandPalette 之外返回 null（支持独立使用）。
 */
export function useCommandPaletteContext(): CommandPaletteContextValue | null {
  return inject(CommandPaletteContext, null);
}

/** 命令面板所在的展示面（官方读 DialogContext 的 `isInline`）。 */
export interface CommandPaletteSurfaceValue {
  /** 是否内联预览（无模态行为）。 */
  readonly isInline: boolean;
}

/** 内部：命令面板展示面上下文。 */
export const CommandPaletteSurfaceContext: InjectionKey<CommandPaletteSurfaceValue> =
  Symbol('AstryxCommandPaletteSurfaceContext');

/** 读取展示面上下文；独立使用时为 null。 */
export function useCommandPaletteSurface(): CommandPaletteSurfaceValue | null {
  return inject(CommandPaletteSurfaceContext, null);
}

/** 登记输入框的 busy 播报 settle 函数；传 null 表示输入框卸载。 */
export type RegisterBusyStartSettle = (settle: (() => void) | null) => void;

/** 内部：官方 `BusyStartSettleContext`。 */
export const BusyStartSettleContext: InjectionKey<RegisterBusyStartSettle | null> =
  Symbol('AstryxCommandPaletteBusyStartSettleContext');

/** 读取 busy settle 登记器；独立使用时为 null。 */
export function useBusyStartSettle(): RegisterBusyStartSettle | null {
  return inject(BusyStartSettleContext, null);
}
