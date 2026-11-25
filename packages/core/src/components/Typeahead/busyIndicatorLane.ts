// Copyright (c) Meta Platforms, Inc. and affiliates.
import {inject, provide, type InjectionKey, type Ref} from 'vue';

const lane: InjectionKey<Ref<boolean> | undefined> =
  Symbol.for('astryx.context.TypeaheadBusyIndicatorLane.v1');

export function provideTypeaheadBusyIndicator(value: Ref<boolean>): void {
  provide(lane, value);
}

export function useTypeaheadBusyIndicator(): Ref<boolean> | undefined {
  const value = inject(lane, undefined);
  provide(lane, undefined);
  return value;
}
