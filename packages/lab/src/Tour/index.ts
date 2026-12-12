// Copyright (c) Meta Platforms, Inc. and affiliates.
import LegacyStep from './TourStep.vue';
import type {TourStep as StepData} from './Tour.types';

export {default as Tour} from './Tour.vue';
export type {TourProps, TourEndReason, TourMissingAnchorBehavior} from './Tour.types';
export type TourStep = StepData;

// The former slot component remains a value export alongside the new data type.
export const TourStep: typeof LegacyStep = LegacyStep;
export {default as LegacyTour} from './LegacyTour.vue';
export {useTour} from './useTour';
export type {LegacyTourProps, TourDismissSource, TourStepProps, UseTourReturn} from './Tour.types';
