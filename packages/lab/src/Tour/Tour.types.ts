// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties, Ref, VNodeChild} from 'vue';
import type {BaseProps} from '@syntrofic/core';
import type {XStyle} from '@syntrofic/core/utils';
import type {LayerAlignment, LayerPlacement} from '@syntrofic/core/Layer';

export type TourEndReason = 'backdrop' | 'escape' | 'close' | 'skip' | 'complete';

export type TourMissingAnchorBehavior = 'center' | 'skipStep' | 'endTour';

export interface TourStep {
  id: string;
  title: VNodeChild;
  body?: VNodeChild;
  anchorRef?: Readonly<Ref<Element | null>> | {readonly current: Element | null};
  placement?: LayerPlacement;
  alignment?: LayerAlignment;
  showAction?: () => void | Promise<void>;
}

export interface TourProps extends /* @vue-ignore */ BaseProps<HTMLDivElement> {
  steps: ReadonlyArray<TourStep>;
  activeId: string | null;
  onActiveIdChange: (id: string) => void;
  onEnd: (reason: TourEndReason) => void;
  missingAnchorBehavior?: TourMissingAnchorBehavior;
  onMissingAnchor?: (id: string) => void;
  hasScrollIntoView?: boolean;
  hasStepCount?: boolean;
  hasSkipButton?: boolean;
  hasBackdrop?: boolean;
  nextLabel?: string;
  doneLabel?: string;
  skipLabel?: string;
  className?: string;
  xstyle?: XStyle;
  style?: CSSProperties;
}

/** Slot-based 0.7.17 tours can still use the original controller. */
export type TourDismissSource = TourEndReason;
export interface LegacyTourProps {
  isActive: boolean;
  onDismiss: (source: TourDismissSource) => void;
  hasBackdrop?: boolean;
  isStepCountShown?: boolean;
}

export interface TourStepProps {
  targetRef: Readonly<Ref<HTMLElement | null>> | {readonly current: HTMLElement | null} | HTMLElement | null;
  heading: VNodeChild;
  placement?: LayerPlacement;
  alignment?: LayerAlignment;
  'data-testid'?: string;
}

/** A read-only view of the controller, backed by live getters in Vue. */
export interface UseTourReturn {
  readonly activeStepIndex: number;
  readonly stepCount: number;
  readonly isFirstStep: boolean;
  readonly isLastStep: boolean;
  next: () => void;
  previous: () => void;
  dismiss: (source: TourDismissSource) => void;
}
