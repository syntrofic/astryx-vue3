import {computed, getCurrentInstance, inject, onBeforeUpdate, provide, shallowRef, type ComputedRef, type InjectionKey, type ShallowRef} from 'vue';
import type {DateTimeInputProps, ISODateTimeString} from './DateTimeInput.types';

type Value = ISODateTimeString | undefined;
interface DateTimeInputValueState {
  currentValue: ComputedRef<Value>;
  committedValue: ComputedRef<Value>;
  isPendingChange: ComputedRef<boolean>;
  isBusy: ComputedRef<boolean>;
  fireChange: (value: Value) => void;
}
const valueKey: InjectionKey<DateTimeInputValueState> = Symbol('DateTimeInputValue');

export function provideDateTimeInputValue(
  props: DateTimeInputProps,
  notify: (value: Value) => void,
) {
  const instance = getCurrentInstance();
  const internal = shallowRef<Value>(props.defaultValue);
  const hasSuppliedValue = () => Object.hasOwn(instance?.vnode.props ?? {}, 'value');
  const isControlled = shallowRef(hasSuppliedValue());
  onBeforeUpdate(() => { isControlled.value = hasSuppliedValue(); });
  const committedValue = computed<Value>(() => isControlled.value ? props.value : internal.value);
  const pending: ShallowRef<{value: Value} | null> = shallowRef(null);
  const currentValue = computed(() => pending.value ? pending.value.value : committedValue.value);
  const isPendingChange = computed(() => pending.value !== null && currentValue.value !== committedValue.value);
  const isBusy = computed(() => props.isLoading === true || isPendingChange.value);
  function fireChange(value: Value): void {
    if (props.isDisabled || props.isLoading) return;
    if (!isControlled.value) internal.value = value;
    notify(value);
    const action = props.changeAction;
    if (!action) return;
    const operation = {value};
    pending.value = operation;
    void (async () => {
      try {
        await action(value);
      } catch (error) {
        const handler = instance?.appContext.config.errorHandler;
        if (handler) handler(error, instance?.proxy ?? null, 'DateTimeInput changeAction');
        else console.error(error);
      } finally {
        if (pending.value === operation) pending.value = null;
      }
    })();
  }
  const state = {currentValue, committedValue, isPendingChange, isBusy, fireChange};
  provide(valueKey, state);
  return state;
}

export function useDateTimeInputValue() {
  return inject(valueKey)!;
}
