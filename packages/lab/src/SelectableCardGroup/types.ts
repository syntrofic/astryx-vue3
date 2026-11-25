// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {Ref, VNodeChild} from 'vue';
import type {FieldContainerStyleProps, SelectableCardProps} from '@syntrofic/core';

interface GroupOptions extends FieldContainerStyleProps {
  /** Ref forwarded to the group element (role radiogroup or group). */
  ref?: Ref<HTMLDivElement>;
  label: string;
  isLabelHidden?: boolean;
  description?: string;
  htmlName?: string;
  isDisabled?: boolean;
  orientation?: 'horizontal' | 'vertical';
  /** The SelectableCardGroupItem cards. The default slot is the Vue outlet. */
  children: VNodeChild;
}

export type SelectableCardGroupProps = GroupOptions & (
  | {selectionMode?: 'single'; value: string | null; onChange: (value: string) => void}
  | {selectionMode: 'multiple'; value: readonly string[]; onChange: (value: string[]) => void}
);

export interface SelectableCardGroupItemProps extends Omit<SelectableCardProps, 'isSelected'> {
  value: string;
}
