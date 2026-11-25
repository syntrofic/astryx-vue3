// Copyright (c) Meta Platforms, Inc. and affiliates.
// Pagination parity fixtures（parity-dom 输入）。

/**
 * @file Pagination.fixtures.ts
 * @position `parity-dom Pagination` 的输入。
 * 「enabled 的上一页/下一页」在官方会附带 tooltip 并在 DOM 里渲染 `<template>`
 * 标记（Tooltip 未移植）→ 相关 fixtures 统一用 `isDisabled`（官方此时不传
 * tooltip，DOM 可精确比较）；启用态交互由单测覆盖。
 */
export const fixtures = [
  {name: 'pages-disabled', props: {page: 3, totalPages: 10, isDisabled: true}},
  {name: 'pages-edge', props: {page: 1, totalPages: 5, isDisabled: true}},
  {name: 'pages-single-page', props: {page: 1, totalPages: 1}},
  {name: 'pages-size-sm', props: {page: 2, totalPages: 5, size: 'sm', isDisabled: true}},
  {name: 'count', props: {page: 2, totalItems: 95, pageSize: 10, variant: 'count', isDisabled: true}},
  {name: 'compact', props: {page: 2, totalPages: 10, variant: 'compact', isDisabled: true}},
  {name: 'compact-first-last', props: {page: 2, totalPages: 10, variant: 'compact', hasFirstLast: true, isDisabled: true}},
  {name: 'none', props: {page: 1, totalPages: 10, variant: 'none', isDisabled: true}},
  {name: 'dots', props: {page: 3, totalPages: 5, variant: 'dots', isDisabled: true}},
  {name: 'label', props: {page: 1, totalPages: 3, label: 'Pager', isDisabled: true}},
  {name: 'empty', props: {page: 1, totalItems: 0}},
] as const;
