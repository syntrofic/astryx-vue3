// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {StyleValue} from 'vue';
import type {XStyle} from '@syntrofic/core/utils';

export interface TabBarProps {
  value: string;
  onChange: (value: string) => void;
  onReselect?: (value: string) => void;
  label?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  moreValue?: string;
  xstyle?: XStyle;
  className?: string;
  style?: StyleValue;
}
