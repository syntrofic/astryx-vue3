// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties, VNodeChild} from 'vue';
import type {InputStatus} from '@syntrofic/core/Field';
import type {Reorderable} from '@syntrofic/core/List';
import type {ColumnWidth} from '@syntrofic/core/Table';
import type {XStyle} from '@syntrofic/core/utils';

export type ListInputChange<T> =
  | {type: 'add'; item: T; index: number}
  | {type: 'remove'; item: T; index: number}
  | {type: 'update'; item: T; previousItem: T; index: number; columnKey?: string};

export interface ListInputValueContext<T> {
  item: T;
  index: number;
  label: string;
  isLabelHidden: boolean;
}

export interface ListInputRenderContext<T> extends ListInputValueContext<T> {
  isDisabled: boolean;
  isLoading: boolean;
  status?: InputStatus;
  statusVariant: 'tooltip';
  updateItem(nextItem: T, columnKey?: string): void;
}

export interface ListInputColumn<T> {
  key: string;
  header: string;
  width?: ColumnWidth;
  renderInput(context: ListInputRenderContext<T>): VNodeChild;
}

export interface ListInputProps<T> {
  label: string;
  description?: string;
  value: T[];
  onChange(next: T[], detail: ListInputChange<T>): void;
  getItemKey(item: T): string | number | bigint;
  createItem(): T;
  columns: ListInputColumn<T>[];
  itemName?: string;
  status?: InputStatus;
  getItemStatus?(item: T, index: number): InputStatus | undefined;
  getFieldStatus?(item: T, columnKey: string, index: number): InputStatus | undefined;
  reorderable?: Reorderable;
  isDisabled?: boolean;
  isLoading?: boolean;
  isLabelHidden?: boolean;
  isOptional?: boolean;
  isRequired?: boolean;
  maxItems?: number;
  containerXstyle?: XStyle;
  containerClassName?: string;
  containerStyle?: CSSProperties;
  controlXstyle?: XStyle;
  controlClassName?: string;
  controlStyle?: CSSProperties;
}
