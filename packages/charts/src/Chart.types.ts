// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {VNodeChild} from 'vue';
import type {BaseProps} from '@syntrofic/core/BaseProps';
import type {VueRef} from '@syntrofic/core/composables';
import type {ChartLegendProps, ChartTooltipProps} from './chrome.types';
import type {ChartMargin, ChartValueFormat, SeriesDef, YBaseline} from './types';

export interface ChartProps extends /* @vue-ignore */ BaseProps<HTMLDivElement> {
  /** Ref forwarded to the root chart container. */
  containerRef?: VueRef<HTMLDivElement>;
  data: Record<string, unknown>[];
  xKey: string;
  formatXValue?: ChartValueFormat;
  series: SeriesDef[];
  height?: number;
  margin?: Partial<ChartMargin>;
  yBaseline?: YBaseline;
  xDomain?: [number, number];
  yDomain?: [number, number];
  grid?: VNodeChild;
  axes?: VNodeChild;
  legend?: boolean | ChartLegendProps;
  tooltip?: boolean | Omit<ChartTooltipProps, 'series'>;
  interactions?: VNodeChild;
  children?: VNodeChild;
  title?: string;
  subtitle?: string;
  className?: string;
  xstyle?: BaseProps<HTMLDivElement>['xstyle'];
}
