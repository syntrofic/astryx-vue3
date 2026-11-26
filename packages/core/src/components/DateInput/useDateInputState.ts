// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, getCurrentInstance, inject, onBeforeUpdate, provide, shallowRef, type ComputedRef, type InjectionKey, type ShallowRef} from 'vue';
import type {DateInputProps, ISODateString} from './DateInput.types';

type Value = ISODateString | undefined;
interface DateInputState {
  currentValue: ComputedRef<Value>;
  shownValue: ComputedRef<Value>;
  isBusy: ComputedRef<boolean>;
  change(value: Value): void;
}
const key: InjectionKey<DateInputState> = Symbol('DateInputState');

export function provideDateInputState(props: DateInputProps, notify: (value: Value) => void): void {
  const instance = getCurrentInstance();
  const hasSuppliedValue = () => Object.hasOwn(instance?.vnode.props ?? {}, 'value');
  const controlled = shallowRef(hasSuppliedValue());
  onBeforeUpdate(() => { controlled.value = hasSuppliedValue(); });

  const internalValue = shallowRef<Value>(props.defaultValue);
  const currentValue = computed(() => controlled.value ? props.value : internalValue.value);
  const pending: ShallowRef<{value: Value} | null> = shallowRef(null);
  const shownValue = computed(() => pending.value === null ? currentValue.value : pending.value.value);
  const isBusy = computed(() => props.isLoading || shownValue.value !== currentValue.value);

  async function settle(operation: {value: Value}, action: NonNullable<DateInputProps['changeAction']>) {
    try {
      await action(operation.value);
    } catch (error) {
      const handler = instance?.appContext.config.errorHandler;
      if (handler) handler(error, instance?.proxy ?? null, 'DateInput changeAction');
      else console.error(error);
    } finally {
      if (pending.value === operation) pending.value = null;
    }
  }

  function change(value: Value): void {
    if (!controlled.value) internalValue.value = value;
    notify(value);
    const action = props.changeAction;
    if (action) {
      const operation = {value};
      pending.value = operation;
      void settle(operation, action);
    }
  }

  const state = {currentValue, shownValue, isBusy, change};
  provide(key, state);
}


export function useDateInputState() {
  return inject(key)!;
}
