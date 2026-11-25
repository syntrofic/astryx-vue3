// Copyright (c) Meta Platforms, Inc. and affiliates.
export type BrushMode = 'x' | 'xy';

export interface BrushRange {
  x: [number, number];
  y?: [number, number];
}

export interface ChartBrushProps {
  mode?: BrushMode;
  onBrush?: (range: BrushRange, data: Record<string, unknown>[]) => void;
  onClear?: () => void;
  color?: string;
  opacity?: number;
}

export interface ChartSelectProps {
  onSelect?: (datum: Record<string, unknown>, index: number) => void;
  onSelectionChange?: (indices: number[]) => void;
  selected?: number[];
  color?: string;
  radius?: number;
}

export interface ChartReferenceLineProps {
  y?: number;
  x?: number;
  color?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
  label?: string;
  labelPosition?: 'start' | 'end';
}

export type ZoomToolbarPosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';

export interface ChartZoomProps {
  onXDomainChange?: (domain: [number, number]) => void;
  onYDomainChange?: (domain: [number, number]) => void;
  zoomSpeed?: number;
  xOnly?: boolean;
  yOnly?: boolean;
  toolbar?: false | ZoomToolbarPosition;
}
