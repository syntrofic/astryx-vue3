// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {InjectionKey} from 'vue';

export const TooltipDescribesContext: InjectionKey<boolean> =
  Symbol.for('astryx.context.TooltipDescribesContext.v1');

export const DESCRIPTION_SUFFIX = '-description';

/** The layer controls visibility, while its child supplies the description. */
export function tooltipIdOf(describedBy: string): string {
  return describedBy.endsWith(DESCRIPTION_SUFFIX)
    ? describedBy.slice(0, -DESCRIPTION_SUFFIX.length) : describedBy;
}

export type TooltipPresentInterest = 'hover' | 'tap' | 'focus' | null;

export interface TooltipPresentInterestState {
  interest: TooltipPresentInterest;
  tapEvent: Event | null;
  isRead: boolean;
}

export const TooltipPresentInterestContext: InjectionKey<{current: TooltipPresentInterestState} | null> =
  Symbol.for('astryx.context.TooltipPresentInterestContext.v1');
