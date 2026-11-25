// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {StyleValue, VNodeChild} from 'vue';
import type {XStyle} from '@syntrofic/core/utils';

export interface TabBarMoreListProps {
  /** The same `TabBarItem` elements given to TabBar. The default slot is the Vue outlet. */
  children?: VNodeChild;
  /** The selected tab's value: its row reads as selected. */
  value?: string;
  /** Called with a row's value when it is chosen. */
  onChange: (value: string) => void;
  xstyle?: XStyle;
  className?: string;
  style?: StyleValue;
}
