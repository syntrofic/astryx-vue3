// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {CSSProperties} from 'vue';
import type {StackItemCrossAlignSelf, StackItemSize} from './StackItem.types';

export type {StackItemCrossAlignSelf, StackItemSize};

export interface StackItemOptions {
  crossAlignSelf?: StackItemCrossAlignSelf;
  size?: StackItemSize;
}

const alignSelf = {center: 'center', start: 'flex-start', end: 'flex-end', stretch: 'stretch'} as const;

/** Bind the returned style to a custom flex item. */
export function stackItem({crossAlignSelf, size = 'static'}: StackItemOptions = {}): CSSProperties {
  return {
    minHeight: 0,
    minWidth: 0,
    ...(size === 'fill' ? {flexGrow: 1} : {flexGrow: 0, flexShrink: 0}),
    ...(crossAlignSelf !== undefined ? {alignSelf: alignSelf[crossAlignSelf]} : {}),
  };
}
