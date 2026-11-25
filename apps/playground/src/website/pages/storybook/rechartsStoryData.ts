// Copyright (c) Meta Platforms, Inc. and affiliates.

export const quarterlyData = [
  {quarter: 'Q1', revenue: 128, costs: 82},
  {quarter: 'Q2', revenue: 156, costs: 94},
  {quarter: 'Q3', revenue: 143, costs: 101},
  {quarter: 'Q4', revenue: 184, costs: 112},
];

export const quarterlySeries = [
  {key: 'revenue', label: 'Revenue', color: 'var(--color-data-categorical-blue)'},
  {key: 'costs', label: 'Costs', color: 'var(--color-data-categorical-orange)'},
] as const;

export function hoverFill(color: string) {
  return `color-mix(in srgb, ${color} 88%, var(--color-tint-hover))`;
}
