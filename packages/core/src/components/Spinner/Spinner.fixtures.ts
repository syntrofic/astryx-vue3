// Copyright (c) Meta Platforms, Inc. and affiliates.
// Spinner parity fixtures（parity-dom 的输入；每个枚举值 + 每个条件分支至少一例）。

/**
 * @file Spinner.fixtures.ts
 * @output Spinner 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs Spinner` 的输入。
 *
 * 覆盖：4 个 size × 4 个 shade（代表组合）、默认分支、字符串 label
 * （aria-labelledby 命名 + Text 子元素）、显式 aria-label、aria-hidden（组合场景，
 * 如 Button/Thumbnail 内）、data-testid、className 透传。
 */

import type {SpinnerShade, SpinnerSize} from './Spinner.types';

/** 官方 4 个尺寸。 */
export const SPINNER_SIZES: readonly SpinnerSize[] = ['sm', 'md', 'lg', 'xl'];

/** 官方 4 个色调。 */
export const SPINNER_SHADES: readonly SpinnerShade[] = ['default', 'onMedia', 'subtle', 'inherit'];

export const fixtures = [
  {name: 'default', props: {}},
  ...SPINNER_SIZES.map(size => ({name: `size-${size}`, props: {size}})),
  ...SPINNER_SHADES.map(shade => ({name: `shade-${shade}`, props: {shade}})),
  {name: 'size-xl-shade-onMedia', props: {size: 'xl', shade: 'onMedia'}},
  {name: 'size-sm-shade-subtle', props: {size: 'sm', shade: 'subtle'}},
  {name: 'label-string', props: {label: 'Loading...'}},
  {name: 'label-string-with-aria-label', props: {label: 'Fetching', 'aria-label': 'Fetching data'}},
  {name: 'aria-label-only', props: {'aria-label': 'Fetching'}},
  {name: 'aria-hidden-composed', props: {size: 'sm', shade: 'onMedia', 'aria-hidden': 'true'}},
  {name: 'data-testid', props: {'data-testid': 'spinner'}},
  {name: 'class-name', props: {className: 'consumer-class'}},
] as const;
