// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/BottomSheet/BottomSheetSwitcherContext.ts

/**
 * @file BottomSheetSwitcher.context.ts
 * @input BottomSheetSwitcher 的状态与注册表
 * @output BottomSheetSwitcherContext（inject key）+ Phase 类型
 * @position BottomSheetSwitcher ↔ BottomSheet(step) 的私有上下文。
 *
 * Vue ↔ React 差异：官方用 React Context；Vue 用 provide/inject。
 * 语义做最小对齐：只保留 step 生命周期/呈现所需字段（见 BottomSheetSwitcher.vue）。
 */

import type {InjectionKey} from 'vue';

/** 官方 BottomSheetSwitcherPhase。 */
export type BottomSheetSwitcherPhase =
  | 'hidden'
  | 'entering'
  | 'active'
  | 'covered'
  | 'aligning'
  | 'fading'
  | 'exiting';

export interface BottomSheetSwitcherContextValue {
  /** 当前受控 activeSheet（水合首帧为 null）。 */
  activeSheet: string | null;
  readonly flowKey: object;
  /** 是否使用 scrim（模态）。 */
  hasScrim: boolean;
  /** step 请求关闭（swipe / 关闭动作）。 */
  requestClose: () => void;
  onCancel: (event: Event) => void;
  /** step 的 dialog 元素登记（供 switcher 的 ref/id/data 使用）。 */
  registerSheetDialog: (sheetId: string, element: HTMLDialogElement | null) => void;
  updateModalOutlet: (sheetId: string, element: HTMLDialogElement, isLatest: boolean) => void;
  registerSheetPanel: (sheetId: string, panel: HTMLElement | null) => void;
  beforePresent: (sheetId: string) => void;
  afterHide: (stackKey: object) => void;
  getReturnTarget: () => HTMLElement | null;
  complete: (sheetId: string, phase: BottomSheetSwitcherPhase) => void;
  alignmentOffset: (sheetId: string) => number;
  ownsScrim: (sheetId: string) => boolean;
  /** 读取某 step 的 phase。 */
  getSheetPhase: (sheetId: string) => BottomSheetSwitcherPhase;
  /** 某 step 是否作为 host 承载 switcher 的公共 dialog 属性（id/class/style）。 */
  isHostSheet: (sheetId: string) => boolean;
  /** switcher 的 dialog 属性（className/style/xstyle 等）。 */
  dialogProps: Record<string, unknown>;
}

export const BottomSheetSwitcherContext: InjectionKey<BottomSheetSwitcherContextValue> =
  Symbol('AstryxBottomSheetSwitcherContext');
