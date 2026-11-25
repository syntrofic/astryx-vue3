// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {Ref, VNodeChild} from 'vue';
import type {LayerAlignment, LayerPlacement} from '@syntrofic/core/Layer';

export type TourDismissSource = 'backdrop' | 'escape' | 'close' | 'skip' | 'complete';

export interface TourProps {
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
