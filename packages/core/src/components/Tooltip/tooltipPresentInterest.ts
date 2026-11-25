// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {InjectionKey} from 'vue';

export type TooltipPresentInterest = 'hover' | 'tap' | 'focus' | null;

export interface TooltipPresentInterestState {
  interest: TooltipPresentInterest;
  tapEvent: Event | null;
  isRead: boolean;
}

export const TooltipPresentInterestContext: InjectionKey<{current: TooltipPresentInterestState} | null> =
  Symbol.for('astryx.context.TooltipPresentInterestContext.v1');
