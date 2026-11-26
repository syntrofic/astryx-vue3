// Copyright (c) Meta Platforms, Inc. and affiliates.
import {toRef, toValue, type MaybeRefOrGetter, type Ref} from 'vue';
import {useClickableContainer, type ClickableContainerResult} from './useClickableContainer';

const FOCUS_INPUT_TYPES = new Set([
  'text', 'password', 'email', 'number', 'search', 'tel', 'url',
  'date', 'datetime-local', 'month', 'time', 'week',
]);
const POPUP_TYPES = new Set(['true', 'menu', 'listbox', 'tree', 'grid', 'dialog']);

type InputContainerControl = HTMLInputElement | HTMLTextAreaElement | HTMLElement;

export interface UseInputContainerOptions {
  containerRef: Readonly<Ref<HTMLElement | null>>;
  inputRef: Readonly<Ref<InputContainerControl | null>> | {readonly current: InputContainerControl | null};
  disabled?: MaybeRefOrGetter<boolean>;
}

/** Forward a click on the input wrapper to its control, preserving nested controls. */
export function useInputContainer(
  options: MaybeRefOrGetter<UseInputContainerOptions>,
): ClickableContainerResult {
  const interactiveRef = toRef(() => {
    const {inputRef} = toValue(options);
    return 'current' in inputRef ? inputRef.current : inputRef.value;
  });

  function activate() {
    const input = interactiveRef.value;
    if (!input) return;
    const tag = input.tagName;
    const popup = input.getAttribute('aria-haspopup');
    const isTrigger = input.getAttribute('role') === 'combobox' ||
      (popup != null && POPUP_TYPES.has(popup));
    if (!isTrigger && (tag === 'TEXTAREA' ||
        (tag === 'INPUT' && FOCUS_INPUT_TYPES.has((input as HTMLInputElement).type)))) {
      input.focus();
    } else {
      input.click();
    }
  }

  return useClickableContainer(() => ({
    containerRef: toValue(options).containerRef,
    interactiveRef,
    disabled: toValue(toValue(options).disabled),
    onClick: activate,
  }));
}
