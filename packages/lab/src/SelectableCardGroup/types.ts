// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {FieldContainerStyleProps, SelectableCardProps} from '@syntrofic/core';

interface GroupOptions extends FieldContainerStyleProps {
  label: string;
  isLabelHidden?: boolean;
  description?: string;
  htmlName?: string;
  isDisabled?: boolean;
  orientation?: 'horizontal' | 'vertical';
}

export type SelectableCardGroupProps = GroupOptions & (
  | {selectionMode?: 'single'; value: string | null; onChange: (value: string) => void}
  | {selectionMode: 'multiple'; value: readonly string[]; onChange: (value: string[]) => void}
);

export interface SelectableCardGroupItemProps extends Omit<SelectableCardProps, 'isSelected'> {
  value: string;
}
