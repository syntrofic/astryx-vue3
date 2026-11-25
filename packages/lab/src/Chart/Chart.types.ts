// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {Ref, VNodeChild} from 'vue';
import type {BandScale, LinearScale} from './scales';

export type YBaseline = 'auto' | 'zero' | 'data';
export type ChartScale = LinearScale | BandScale;

export interface ChartMargin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface DataPoint {
  x: number | string | null;
  y: number;
  px: number;
  py: number;
}

export interface ChartContext {
  width: number;
  height: number;
  margin: ChartMargin;
  xKey: string;
  data: Record<string, unknown>[];
  xScale: ChartScale;
  yScale: LinearScale;
  svgRef: Readonly<Ref<SVGSVGElement | null>>;
  /** Unique clip path for marks that opt into the plot boundary. */
  clipPathId: string;
  pointerToData: (event: PointerEvent) => DataPoint;
  pixelToData: (px: number, py: number) => DataPoint;
}

export interface ChartProps {
  data: Record<string, unknown>[];
  xKey: string;
  yKeys: string[];
  height?: number;
  margin?: Partial<ChartMargin>;
  yBaseline?: YBaseline;
  xDomain?: [number, number];
  yDomain?: [number, number];
  interactive?: boolean;
  label?: string;
  children?: VNodeChild;
}

export interface ChartAxisProps {
  position: 'top' | 'right' | 'bottom' | 'left';
  tickCount?: number;
  maxTicks?: number;
  tickFormat?: (value: unknown) => string;
  truncate?: number;
  animated?: boolean;
}

export interface ChartGridProps {
  horizontal?: boolean;
  vertical?: boolean;
}

export interface ChartBarProps {
  dataKey: string;
  color: string;
  radius?: number;
}

export interface ChartDotProps {
  dataKey: string;
  color: string;
  radius?: number;
}

export interface ChartLineProps {
  dataKey: string;
  color: string;
  strokeWidth?: number;
  dots?: boolean;
  dotRadius?: number;
}

export type ChartCrosshairMode = 'x' | 'y' | 'xy' | false;

export interface ChartTooltipProps {
  render?: (datum: Record<string, unknown>, index: number) => VNodeChild;
  crosshair?: ChartCrosshairMode;
  crosshairLabels?: boolean;
  snap?: boolean;
  xFormat?: (value: number | string | null) => string;
  yFormat?: (value: number) => string;
  crosshairColor?: string;
  dot?: boolean;
}

/** A filled band between two data fields or between a field and a baseline. */
export interface ChartAreaProps {
  yUpper?: string;
  yLower?: string;
  baseline?: string;
  color: string;
  opacity?: number;
  stroke?: boolean;
  strokeWidth?: number;
}

/** Whiskers spanning the lower and upper fields of each datum. */
export interface ChartErrorBarProps {
  yUpper: string;
  yLower: string;
  color?: string;
  strokeWidth?: number;
  capWidth?: number;
}

/** Filled candlesticks and open-high-low-close bars on a band scale. */
export interface ChartCandlestickProps {
  high: string;
  low: string;
  open: string;
  close: string;
  variant?: 'default' | 'bar';
  upColor?: string;
  downColor?: string;
  color?: string;
  bodyWidth?: number;
  strokeWidth?: number;
  radius?: number;
}

export interface ChartDotGLProps {
  dataKey: string;
  color: string;
  size?: number;
  opacity?: number;
}

export interface ChartHeatmapGLProps {
  xKey: string;
  yKey: string;
  valueKey: string;
  colorRange: string[];
  domain?: [number, number];
  cellGap?: number;
}

export interface ChartStreamGLHandle {
  push(x: number, y: number): void;
  clear(): void;
}

export interface ChartStreamGLProps {
  handleRef?: Ref<ChartStreamGLHandle | null> | ((handle: ChartStreamGLHandle | null) => void);
  color: string;
  bufferSize?: number;
  lineWidth?: number;
  opacity?: number;
}
