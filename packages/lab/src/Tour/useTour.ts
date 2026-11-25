// Copyright (c) Meta Platforms, Inc. and affiliates.
import {inject} from 'vue';
import {tourContext} from './TourContext';
import type {UseTourReturn} from './Tour.types';

export function useTour(): UseTourReturn | null {
  const tour = inject(tourContext, null);
  if (tour == null) return null;
  return {
    get activeStepIndex() { return tour.activeStepIndex; },
    get stepCount() { return tour.stepCount; },
    get isFirstStep() { return tour.activeStepIndex <= 0; },
    get isLastStep() { return tour.stepCount > 0 && tour.activeStepIndex === tour.stepCount - 1; },
    next: tour.next,
    previous: tour.previous,
    dismiss: tour.dismiss,
  };
}
