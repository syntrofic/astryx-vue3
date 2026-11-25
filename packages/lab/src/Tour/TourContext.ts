// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {InjectionKey} from 'vue';
import type {TourDismissSource} from './Tour.types';

interface TourContextValue {
  registerStep: (id: string) => () => void;
  readonly activeStepId: string | null;
  readonly activeStepIndex: number;
  readonly stepCount: number;
  readonly isStepCountShown: boolean;
  readonly hasBackdrop: boolean;
  next: () => void;
  previous: () => void;
  dismiss: (source: TourDismissSource) => void;
  getOpener: () => HTMLElement | null;
}

export const tourContext: InjectionKey<TourContextValue> = Symbol('astryx.Tour');
