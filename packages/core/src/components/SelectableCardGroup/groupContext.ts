// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {InjectionKey} from 'vue';

interface GroupContext {
  readonly inputType: 'checkbox' | 'radio';
  readonly groupName: string;
  readonly submitName: string;
  readonly isDisabled: boolean;
  readonly isClearable: boolean;
  isSelected(value: string): boolean;
  change(value: string, selected: boolean): void;
}

export const selectableCardGroupKey: InjectionKey<GroupContext> = Symbol('astryx.SelectableCardGroup');
