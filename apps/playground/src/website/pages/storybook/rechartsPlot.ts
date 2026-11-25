// Copyright (c) Meta Platforms, Inc. and affiliates.

import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {
  Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
  type TooltipContentProps,
} from 'recharts';
import {hoverFill, quarterlyData, quarterlySeries} from './rechartsStoryData';

const axisTickStyle = {
  fill: 'var(--color-text-secondary)',
  fontFamily: 'var(--font-family-body)',
  fontSize: 'var(--text-supporting-size)',
};

const xAxisStroke = {stroke: 'var(--color-border-emphasized)'};
const cursorStyle = {fill: 'var(--color-tint-hover)', fillOpacity: 0.05};

function SeriesCue({color}: {color: string}) {
  return createElement('svg', {width: 28, height: 12, 'aria-hidden': true, focusable: false},
    createElement('line', {stroke: color, strokeWidth: 3, x1: 1, x2: 27, y1: 6, y2: 6}),
  );
}

function SeriesLegend() {
  return createElement('ul', {className: 'themed-bar-story__legend', 'aria-label': 'Chart series'},
    quarterlySeries.map(({key, color, label}) =>
      createElement('li', {key, className: 'themed-bar-story__series'},
        createElement(SeriesCue, {color}),
        createElement('span', {className: 'themed-bar-story__supporting'}, label),
      ),
    ),
  );
}

function SeriesTooltip({active, label, payload}: TooltipContentProps) {
  if (!active || !payload?.length) return null;
  return createElement('div', {className: 'themed-bar-story__tooltip', 'data-chart-tooltip': '', role: 'status'},
    createElement('span', {className: 'themed-bar-story__supporting'}, label),
    payload.map(entry => {
      const definition = quarterlySeries.find(series => series.key === entry.dataKey);
      if (!definition) return null;
      return createElement('div', {
        key: definition.key, className: 'themed-bar-story__tooltip-row', 'data-series-cue': definition.key,
      },
      createElement('span', {className: 'themed-bar-story__series'},
        createElement(SeriesCue, {color: definition.color}), definition.label,
      ),
      createElement('span', null, String(entry.value)));
    }),
  );
}

interface PlotProps {
  barRadius: number;
  highlightRevenue: boolean;
}

function QuarterlyPlot({barRadius, highlightRevenue}: PlotProps) {
  const bars = quarterlySeries.map(({key, label, color}) => createElement(Bar, {
    key,
    dataKey: key,
    name: label,
    fill: key === 'revenue' && highlightRevenue ? hoverFill(color) : color,
    activeBar: {fill: hoverFill(color)},
    isAnimationActive: false,
    radius: [barRadius, barRadius, 0, 0],
  }));
  const chart = createElement(BarChart,
    {
      data: quarterlyData,
      accessibilityLayer: true,
      title: 'Quarterly performance',
      desc: 'Revenue and costs for Q1 through Q4',
    },
    createElement(CartesianGrid, {stroke: 'var(--color-border)', strokeDasharray: '4 4', vertical: false}),
    createElement(XAxis, {dataKey: 'quarter', axisLine: xAxisStroke, tick: axisTickStyle, tickLine: xAxisStroke}),
    createElement(YAxis, {axisLine: false, tick: axisTickStyle, tickLine: false}),
    createElement(Tooltip, {content: SeriesTooltip, cursor: cursorStyle}),
    createElement(Legend, {content: createElement(SeriesLegend)}),
    ...bars,
  );
  return createElement(ResponsiveContainer, {children: chart});
}

export function mountRechartsPlot(element: HTMLElement) {
  const root = createRoot(element);
  return {
    render: (props: PlotProps) => root.render(createElement(QuarterlyPlot, props)),
    unmount: () => root.unmount(),
  };
}
