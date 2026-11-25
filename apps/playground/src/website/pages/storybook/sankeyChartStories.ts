// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNode} from 'vue';
import {Stack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {
  SankeyChart, SankeyGrid, SankeyLabel, SankeyLink, SankeyNode,
  type SankeyChartProps, type SankeyLabelProps, type SankeyLinkProps,
} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';
import {
  autoNodes, autoLinks, bizNodes, bizLinks, bizColumns, budgetNodes, budgetLinks, budgetColumns,
  deepNodes, deepLinks, deepColumns, demoNodes, demoLinks, demoColumns,
  funnelNodes, funnelLinks, funnelColumns, revenueNodes, revenueLinks, revenueColumns, formatBudget,
} from './sankeyStoryData';

interface Scenario {
  title: string;
  description: string;
  chart: SankeyChartProps;
  link?: SankeyLinkProps;
  label?: SankeyLabelProps;
  grid?: boolean;
  glow?: boolean;
  framed?: boolean;
}

function sankey(name: string, scenario: Scenario): Fixture {
  return story(name, () => () => {
    const chart: VNode = h(SankeyChart, {...scenario.chart}, {default: () => [
      scenario.grid === false ? null : h(SankeyGrid),
      h(SankeyLink, {...scenario.link}),
      h(SankeyNode, {glow: scenario.glow ?? true}),
      h(SankeyLabel, {...scenario.label}),
    ]});
    return h(Stack, {direction: 'vertical', gap: 4}, {default: () => [
      h(Heading, {level: 3}, {default: () => scenario.title}),
      h(Text, {type: 'body', color: 'secondary'}, {default: () => scenario.description}),
      scenario.framed ? h('div', {style: {
        maxWidth: '600px', border: '1px solid var(--color-border, #ddd)', borderRadius: '12px', overflow: 'hidden',
      }}, [chart]) : chart,
    ]});
  });
}

const funnel = {nodes: funnelNodes, links: funnelLinks, columns: funnelColumns, height: 340};

export default [
  sankey('ConversionFunnel', {
    title: 'Conversion Funnel', description: 'User journey · Last 30 days', chart: {...funnel, height: 360},
  }),
  sankey('RevenueFlow', {
    title: 'Revenue Sources', description: 'Channel attribution · March 2026',
    chart: {nodes: revenueNodes, links: revenueLinks, columns: revenueColumns, height: 420},
    link: {opacity: 0.65, tension: 0.55},
  }),
  sankey('AutoColumns', {
    title: 'Auto Column Detection', description: 'No explicit columns — topologically sorted',
    chart: {nodes: autoNodes, links: autoLinks, height: 280},
    grid: false, link: {tension: 0.6}, label: {showPercent: false},
  }),
  sankey('ManyColumns', {
    title: 'Deep Funnel (6 stages)', description: 'Scrolls horizontally when columns exceed container width',
    chart: {nodes: deepNodes, links: deepLinks, columns: deepColumns, height: 360, minColumnWidth: 160}, framed: true,
  }),
  sankey('BusinessFunnel', {
    title: 'Acquisition Funnel', description: 'Blue = progression · Gray = drop-off',
    chart: {nodes: bizNodes, links: bizLinks, columns: bizColumns, height: 380}, link: {opacity: 0.6},
  }),
  sankey('WideBarStyle', {
    title: 'Survey Flow', description: 'Wider node bars with rotated text labels',
    chart: {nodes: demoNodes, links: demoLinks, columns: demoColumns, height: 380, nodeGap: 8},
    link: {opacity: 0.5, tension: 0.5},
  }),
  sankey('USFederalBudget', {
    title: 'US Federal Budget FY2020', description: 'Revenue sources → receiving agencies (vega-datasets/budget.json)',
    chart: {nodes: budgetNodes, links: budgetLinks, columns: budgetColumns, height: 480},
    link: {opacity: 0.6, tension: 0.5}, label: {formatValue: formatBudget},
  }),
  sankey('Monochrome', {
    title: 'Petroleum Flow', description: 'Monochrome — flat color, no gradients',
    chart: {...funnel, nodeColor: '#1a1a1e'}, grid: false, glow: false, link: {color: '#1a1a1e', opacity: 0.75},
  }),
  sankey('SourceColored', {
    title: 'Source-Colored Links', description: 'Each ribbon matches its source node', chart: funnel, link: {color: 'source'},
  }),
  sankey('TargetColored', {
    title: 'Target-Colored Links', description: 'Each ribbon matches its destination node', chart: funnel, link: {color: 'target'},
  }),
  sankey('LeanedSourceGradient', {
    title: 'Source-Leaned Gradient', description: 'bias=0.2 — holds source color, transitions near target',
    chart: funnel, link: {color: {gradient: 0.2}},
  }),
  sankey('LeanedTargetGradient', {
    title: 'Target-Leaned Gradient', description: 'bias=0.8 — transitions early, holds target color',
    chart: funnel, link: {color: {gradient: 0.8}},
  }),
] satisfies readonly Fixture[];
