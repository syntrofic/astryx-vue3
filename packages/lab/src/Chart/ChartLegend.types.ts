// Copyright (c) Meta Platforms, Inc. and affiliates.
export interface ChartLegendItem {
  label: string;
  color: string;
}

export interface ChartLegendProps {
  items?: ChartLegendItem[];
  gradient?: string[];
  domain?: [number, number];
  label?: string;
  ticks?: number;
  tickFormat?: (value: number) => string;
}
