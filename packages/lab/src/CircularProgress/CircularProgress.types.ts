// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties, VNodeChild} from 'vue';
import type {XStyle} from '@syntrofic/core/utils';

export interface CircularProgressVariantMap {
  accent: true;
  success: true;
  warning: true;
  error: true;
  neutral: true;
}
export type CircularProgressVariant = keyof CircularProgressVariantMap;
export type CircularProgressSize = 'sm' | 'md' | 'lg';

export interface CircularProgressProps {
  value?: number;
  max?: number;
  label: string;
  isLabelHidden?: boolean;
  hasValueLabel?: boolean;
  formatValueLabel?: (value: number, max: number) => string;
  children?: VNodeChild;
  size?: CircularProgressSize;
  variant?: CircularProgressVariant;
  isIndeterminate?: boolean;
  isDisabled?: boolean;
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties | string;
  'data-testid'?: string;
}
