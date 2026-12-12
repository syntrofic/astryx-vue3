// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {VNodeChild} from 'vue';
import type {LegendItem} from './legend';
import type {TooltipSeriesValue} from './tooltip';
import type {ChartValueFormat, SeriesDef} from './types';

export interface ChartAxisProps {
  position: 'top' | 'right' | 'bottom' | 'left';
  tickCount?: number;
  maxTicks?: number;
  formatTick?: ChartValueFormat;
  truncate?: number;
  animated?: boolean;
  showAxisLine?: boolean;
  showTicks?: boolean;
}

export interface LegacyChartAxisProps extends ChartAxisProps {
  /** @deprecated Use formatTick. Takes effect only when formatTick is omitted. */
  tickFormat?: (value: unknown) => string | null | undefined;
}

export interface ChartGridProps {
  horizontal?: boolean;
  vertical?: boolean;
  tickCount?: number;
}

export type LegendPosition = 'top' | 'bottom' | 'start' | 'end';
export type LegendAlignment = 'start' | 'center' | 'end';
export interface ChartLegendProps {
  items?: LegendItem[];
  position?: LegendPosition;
  alignment?: LegendAlignment;
}

export type ChartSwatchVariant = 'square' | 'line';
export interface ChartSwatchProps {
  color: string;
  variant?: ChartSwatchVariant;
}

export type ChartTooltipPlacement = 'auto' | 'right' | 'left' | 'top';
export interface ChartTooltipProps {
  series?: readonly SeriesDef[];
  render?: (x: unknown, rows: TooltipSeriesValue[]) => VNodeChild;
  hoverIndicator?: boolean;
  showHoverDots?: boolean;
  placement?: ChartTooltipPlacement;
}
