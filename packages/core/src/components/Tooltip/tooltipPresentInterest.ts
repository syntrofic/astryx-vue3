// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {InjectionKey} from 'vue';

export const TooltipDescribesContext: InjectionKey<boolean> =
  Symbol.for('astryx.context.TooltipDescribesContext.v1');

export type TooltipPresentInterest = 'hover' | 'tap' | 'focus' | null;

export interface TooltipPresentInterestState {
  interest: TooltipPresentInterest;
  tapEvent: Event | null;
  isRead: boolean;
}

export const TooltipPresentInterestContext: InjectionKey<{current: TooltipPresentInterestState} | null> =
  Symbol.for('astryx.context.TooltipPresentInterestContext.v1');
