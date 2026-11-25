import {h, type Component} from 'vue';
import {ListInput, type ListInputProps} from '@syntrofic/lab';

/** Preserve the record type across all controlled props at Vue's render-function boundary. */
export function renderListInput<T>(props: ListInputProps<T>) {
  return h(ListInput as Component, props);
}
