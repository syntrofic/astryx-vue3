// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties, VNodeChild} from 'vue';
import type {XStyle} from '@syntrofic/core';

export type StatDeltaDirection = 'up' | 'down' | 'flat';
export type StatDeltaSentiment = 'positive' | 'negative' | 'neutral';
export type StatSize = 'sm' | 'md' | 'lg';

/** Pre-formatted change and its trend; sentiment can override the trend color. */
export interface StatDelta {
  value: string;
  direction: StatDeltaDirection;
  sentiment?: StatDeltaSentiment;
}

export interface StatProps {
  label: string;
  /** A pre-formatted metric, or the named value slot. */
  value?: VNodeChild;
  delta?: StatDelta;
  description?: string;
  /** Optional trend visualization, also available as the media slot. */
  media?: VNodeChild;
  size?: StatSize;
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties;
}
