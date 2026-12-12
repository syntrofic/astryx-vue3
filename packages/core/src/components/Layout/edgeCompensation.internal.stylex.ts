// Copyright (c) Meta Platforms, Inc. and affiliates.
// Internal classes shared by TabList, Tab and TabMenu. Layout owns the inset
// calculation and defines the matching rules in tabListEdge.css.
import './tabListEdge.css';

export const tabListEdge = {
  root: 'astryx-tab-list__edge',
  bleed: 'astryx-tab-list__edge--bleed',
  outsetStart: 'astryx-tab-list__edge--outset-start',
  outsetEnd: 'astryx-tab-list__edge--outset-end',
  strip: 'astryx-tab-list__edge-strip',
} as const;

export const tabEdgeStop = {stop: 'astryx-tab-list__edge-stop'} as const;
