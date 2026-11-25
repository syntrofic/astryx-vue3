// Copyright (c) Meta Platforms, Inc. and affiliates.
import {toValue, watch, type MaybeRefOrGetter} from 'vue';
import {
  createDragToSnapPoints,
  type DragToSnapPoints,
  type DragToSnapPointsOptions,
} from './createDragToSnapPoints';

export interface UseDragToSnapPointsResult {
  /** Settle without a drag, such as after a keyboard action. */
  readonly settleTo: (index: number) => void;
}

/** Attach a drag to the element and recreate it only when setup options change. */
export function useDragToSnapPoints(
  element: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options: MaybeRefOrGetter<DragToSnapPointsOptions>,
): UseDragToSnapPointsResult {
  let drag: DragToSnapPoints | undefined;
  watch(
    [
      () => toValue(element),
      () => toValue(options).axis,
      () => JSON.stringify(toValue(options).snapPoints),
      () => toValue(options).flickThreshold,
    ],
    ([target, axis, points, flickThreshold], _previous, onCleanup) => {
      if (!target) return;
      const instance = createDragToSnapPoints(target, {
        axis,
        snapPoints: JSON.parse(points) as number[],
        flickThreshold,
        onSettle: index => toValue(options).onSettle(index),
      });
      drag = instance;
      onCleanup(() => {
        drag = undefined;
        instance.destroy();
      });
    },
    {immediate: true, flush: 'post'},
  );
  return {settleTo: index => drag?.settleTo(index)};
}
