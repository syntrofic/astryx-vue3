// Copyright (c) Meta Platforms, Inc. and affiliates.
import {onScopeDispose, toValue, watchEffect, type MaybeRefOrGetter} from 'vue';
import {
  createLongPressDetector,
  type LongPressDetectorOptions,
  type LongPressTolerance,
} from './longPressDetector';

export type UseLongPressOptions = LongPressDetectorOptions;
export type {LongPressTolerance};

export interface UseLongPressHandlers {
  onTouchStart: (event: TouchEvent) => void;
  onTouchMove: (event: TouchEvent) => void;
  onTouchEnd: (event?: TouchEvent) => void;
  onTouchCancel: (event?: TouchEvent) => void;
  start: (point: {x: number; y: number}) => void;
  moveTo: (point: {x: number; y: number}) => boolean;
  cancel: () => void;
}

export interface LongPressDetectorHandlers extends Omit<UseLongPressHandlers, 'start'> {
  start: (point: {x: number; y: number}, tolerance?: LongPressTolerance) => void;
}

export function useLongPress(options: MaybeRefOrGetter<UseLongPressOptions>): UseLongPressHandlers {
  const {start, ...handlers} = useLongPressDetector(options);
  return {...handlers, start: point => start(point)};
}

export function useLongPressDetector(
  options: MaybeRefOrGetter<UseLongPressOptions>,
): LongPressDetectorHandlers {
  const detector = createLongPressDetector({...toValue(options)});
  watchEffect(() => {
    detector.setOptions({...toValue(options)});
  }, {flush: 'post'});
  onScopeDispose(detector.cancel);
  return {
    onTouchStart: detector.touchStart,
    onTouchMove: detector.touchMove,
    onTouchEnd: detector.touchEnd,
    onTouchCancel: detector.touchEnd,
    start: detector.start,
    moveTo: detector.moveTo,
    cancel: detector.cancel,
  };
}
