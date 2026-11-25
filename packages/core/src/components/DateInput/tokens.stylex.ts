// Copyright (c) Meta Platforms, Inc. and affiliates.

export const WEEKS_PER_PANE = 6;

export const dateInputTouchSizes = {
  daySize: '44px',
  wheelItemSize: '28px',
} as const;

const {daySize, wheelItemSize} = dateInputTouchSizes;
export const dateInputTouchGeometry = {
  paneBlockSize: `calc(${WEEKS_PER_PANE} * ${daySize})`,
  paneRows: `repeat(${WEEKS_PER_PANE}, 1fr)`,
  wheelEdgePadding: `calc((${WEEKS_PER_PANE} * ${daySize} - ${wheelItemSize}) / 2)`,
} as const;
