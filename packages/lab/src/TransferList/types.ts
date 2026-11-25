// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties, VNodeChild} from 'vue';
import type {ComplexSelectorProps, Reorderable, SizeValue, XStyle} from '@syntrofic/core';

export interface TransferListOption<T extends string = string> {
  value: T;
  label: string;
  description?: VNodeChild;
  group?: string;
  isTransferDisabled?: boolean;
  disabledMessage?: string;
}

export interface TransferListContentProps<T extends string = string> {
  options: readonly TransferListOption<T>[];
  selectedLabel?: string;
  availableLabel?: string;
  hasSearch?: boolean;
  searchLabel?: string;
  searchPlaceholder?: string;
  hasSelectAll?: boolean;
  hasClear?: boolean;
  renderOption?: (option: TransferListOption<T>) => VNodeChild;
  selectedEmptyText?: string;
  availableEmptyText?: string;
  noResultsText?: string;
}
export interface TransferListProps<T extends string = string> extends TransferListContentProps<T> {
  label: string;
  isLabelHidden?: boolean;
  description?: string;
  isDisabled?: boolean;
  value: readonly T[];
  onChange?: (value: readonly T[]) => void;
  reorderable?: Reorderable<T>;
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties;
}

export type TransferListSelectorCommitBehavior = 'immediate' | 'staged';

export interface TransferListSelectorProps<T extends string = string> extends TransferListContentProps<T> {
  label: string;
  triggerLabel?: VNodeChild;
  isLabelHidden?: boolean;
  description?: string;
  isOptional?: boolean;
  isRequired?: boolean;
  isDisabled?: boolean;
  isLoading?: boolean;
  status?: ComplexSelectorProps['status'];
  statusVariant?: ComplexSelectorProps['statusVariant'];
  labelTooltip?: string;
  size?: ComplexSelectorProps['size'];
  width?: SizeValue;
  placement?: ComplexSelectorProps['placement'];
  controlXstyle?: XStyle;
  controlClassName?: string;
  controlStyle?: ComplexSelectorProps['controlStyle'];
  'data-testid'?: string;
  value: readonly T[];
  onChange?: (value: readonly T[]) => void;
  changeAction?: (value: readonly T[]) => void | Promise<void>;
  commitBehavior?: TransferListSelectorCommitBehavior;
  applyLabel?: string;
  cancelLabel?: string;
  reorderable?: Reorderable<T>;
}
