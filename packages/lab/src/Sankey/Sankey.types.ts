// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {VNodeChild} from 'vue';
import type {SankeyColumn, SankeyLinkDatum, SankeyNodeDatum} from './types';

export interface SankeyChartProps {
  nodes: SankeyNodeDatum[];
  links: SankeyLinkDatum[];
  /** Omitted columns are assigned topologically. */
  columns?: SankeyColumn[];
  height?: number;
  nodeWidth?: number;
  nodeGap?: number;
  nodeColor?: string;
  minColumnWidth?: number;
  label?: string;
  children?: VNodeChild;
}

export type SankeyLinkColor = 'gradient' | 'source' | 'target' | {gradient: number} | (string & {});

export interface SankeyLinkProps {
  color?: SankeyLinkColor;
  opacity?: number;
  tension?: number;
}

export interface SankeyNodeProps {
  glow?: boolean;
}

export interface SankeyLabelProps {
  showPercent?: boolean;
  formatValue?: (value: number) => string;
}

export interface SankeyGridProps {
  dashArray?: string;
  color?: string;
  opacity?: number;
  showHeaders?: boolean;
}
