// Copyright (c) Meta Platforms, Inc. and affiliates.
import {shallowRef, toValue, type MaybeRefOrGetter, type Ref} from 'vue';
import type {ChartStreamGLHandle} from './Chart.types';

export interface UseChartRangeOptions {
  /** Width of the sliding window in X-axis units. */
  xWindow: number;
  /** Set a constant domain to disable automatic Y-range tracking. */
  yDomain?: [number, number];
  /** Extra space on either side of the tracked Y range, as a fraction of that range. */
  yPadding?: number;
  /** Center the automatically tracked range at zero. */
  yCenter?: boolean;
}

export interface UseChartRangeReturn {
  readonly xDomain: [number, number];
  readonly yDomain: [number, number];
  push(
    x: number,
    y: number,
    streamRef?: Readonly<Ref<ChartStreamGLHandle | null>> | {readonly current: ChartStreamGLHandle | null},
  ): void;
  reset(): void;
}

/** Track the declared chart domains and push samples to an optional stream layer. */
export function useChartRange(options: MaybeRefOrGetter<UseChartRangeOptions>): UseChartRangeReturn {
  const initialDomain = toValue(options).yDomain;
  const xDomain = shallowRef<[number, number]>([0, 0]);
  const yDomain = shallowRef<[number, number]>(initialDomain ?? [0, 1]);
  let min = initialDomain?.[0] ?? Infinity;
  let max = initialDomain?.[1] ?? -Infinity;

  return {
    get xDomain() { return xDomain.value; },
    get yDomain() { return toValue(options).yDomain ?? yDomain.value; },
    push(x, y, streamRef) {
      const stream = streamRef && ('value' in streamRef ? streamRef.value : streamRef.current);
      stream?.push(x, y);
      const {xWindow, yDomain: fixedDomain, yPadding = 0.1, yCenter} = toValue(options);
      xDomain.value = x >= xWindow ? [x - xWindow, x] : [0, Math.max(x, 1)];
      if (fixedDomain || !Number.isFinite(y) || (y >= min && y <= max)) return;
      min = Math.min(min, y);
      max = Math.max(max, y);
      const padding = (max - min || 1) * yPadding;
      const lower = min - padding;
      const upper = max + padding;
      const bound = Math.max(Math.abs(lower), Math.abs(upper));
      yDomain.value = yCenter ? [-bound, bound] : [lower, upper];
    },
    reset() {
      const fixedDomain = toValue(options).yDomain;
      min = fixedDomain?.[0] ?? Infinity;
      max = fixedDomain?.[1] ?? -Infinity;
      xDomain.value = [0, 0];
      yDomain.value = fixedDomain ?? [0, 1];
    },
  };
}
