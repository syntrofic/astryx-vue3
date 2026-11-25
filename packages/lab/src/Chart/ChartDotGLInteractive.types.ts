// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {VNodeChild} from 'vue';

export interface ChartDotGLInteractiveProps {
  /** Data key for the y coordinate. */
  dataKey: string;
  /** Dot fill color as a hex string. */
  color: string;
  size?: number;
  opacity?: number;
  /** Optional replacement for the default point tooltip. */
  renderTooltip?: (datum: Record<string, unknown>, index: number) => VNodeChild;
}
