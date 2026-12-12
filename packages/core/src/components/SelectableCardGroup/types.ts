// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {VNodeChild} from 'vue';
import type {FieldPartStyleProps} from '../Field/fieldParts';
import type {SelectableCardProps} from '../SelectableCard';

// vue-tsc names this interface in the component's expanded union declaration.
export interface GroupOptions extends FieldPartStyleProps {
  label: string;
  isLabelHidden?: boolean;
  description?: string;
  htmlName?: string;
  isDisabled?: boolean;
  orientation?: 'horizontal' | 'vertical';
  /** The SelectableCardGroupItem cards. The default slot is the Vue outlet. */
  children?: VNodeChild;
}

export type SelectableCardGroupProps = GroupOptions & (
  | {type?: 'single'; value: string | null; onChange: (value: string) => void}
  | {type: 'singleClearable'; value: string | null; onChange: (value: string | null) => void}
  | {type: 'multiple'; value: readonly string[]; onChange: (value: string[]) => void}
);

/** Accept the previous Lab selectionMode spelling during migration. */
export type CompatibleGroupProps = GroupOptions & (
  | {type?: 'single'; selectionMode?: 'single'; value: string | null; onChange: (value: string) => void}
  | {type: 'singleClearable'; selectionMode?: never; value: string | null; onChange: (value: string | null) => void}
  | (({type: 'multiple'; selectionMode?: never} | {type?: never; selectionMode: 'multiple'}) &
     {value: readonly string[]; onChange: (value: string[]) => void})
);

export interface SelectableCardGroupItemProps extends Omit<SelectableCardProps, 'isSelected' | 'value'> {
  value: string;
}
