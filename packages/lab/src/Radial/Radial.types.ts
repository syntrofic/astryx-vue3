// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {VNodeChild} from 'vue';

export interface RadialChartProps {
  data: Record<string, unknown>[];
  height?: number;
  axes?: string[];
  valueKey?: string;
  labelKey?: string;
  innerRadius?: number;
  padAngle?: number;
  interactive?: boolean;
  label?: string;
  children?: VNodeChild;
}

export interface RadialGridProps {
  rings?: number;
}

export interface RadialAreaProps {
  dataKey: string;
  color: string;
  opacity?: number;
  strokeWidth?: number;
  dots?: boolean;
  dotRadius?: number;
}

export interface RadialAxisProps {
  labelOffset?: number;
}

export interface RadialSliceProps {
  colors: string[];
  cornerRadius?: number;
  labels?: boolean;
  labelThreshold?: number;
}

export interface RadialTooltipDatum {
  label: string;
  value: number;
  percentage?: number;
  index: number;
}

export interface RadialTooltipProps {
  render?: (datum: RadialTooltipDatum) => VNodeChild;
  highlight?: boolean;
  highlightOffset?: number;
}
