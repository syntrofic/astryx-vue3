// Copyright (c) Meta Platforms, Inc. and affiliates.
import {inject, provide, type InjectionKey, type Ref} from 'vue';

interface CommittedChoices {
  key: string;
  ids: ReadonlySet<string>;
  isAtLimit: boolean;
  initialQuery?: () => string;
}

type ContextValue = Readonly<Ref<CommittedChoices>> | undefined;
const context: InjectionKey<ContextValue> =
  Symbol.for('astryx.context.CommittedChoicesKeyContext.v1');

export function provideCommittedChoices(value: ContextValue): void {
  provide(context, value);
}

export function useCommittedChoices(): ContextValue {
  const value = inject(context, undefined);
  // A typeahead rendered inside this menu belongs to a separate field.
  provideCommittedChoices(undefined);
  return value;
}
