// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted for Vue from Astryx 0.7.23, src/utils/radioGroupTabStop.ts.
import {onBeforeUnmount, type Ref} from 'vue';

/** Even after a controlled re-render in Chromium, Tab must leave the group. */
export function useRadioTabStop(root: Readonly<Ref<HTMLElement | null>>, name: string) {
  let pending: (() => void) | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function radios() {
    return Array.from(root.value?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [])
      .filter(radio => radio.name === name);
  }

  function restore() {
    if (timer != null) clearTimeout(timer);
    timer = undefined;
    pending?.();
    pending = undefined;
  }
  onBeforeUnmount(restore);

  function onKeydown(event: KeyboardEvent) {
    if (event.key !== 'Tab' || event.ctrlKey || event.metaKey) return;
    restore();
    const owned = radios();
    // Ignore other controls and nested groups, including those in a different realm.
    if (!owned.some(radio => radio === event.target)) return;
    const saved = owned.filter(radio => radio !== event.target)
      .map(radio => [radio, radio.getAttribute('tabindex')] as const);
    for (const [radio] of saved) radio.tabIndex = -1;
    pending = () => {
      for (const [radio, value] of saved) {
        if (value == null) radio.removeAttribute('tabindex');
        else radio.setAttribute('tabindex', value);
      }
    };
    timer = setTimeout(restore, 0);
  }

  function afterClear() {
    restore();
    const owned = radios();
    if (owned.some(radio => radio.checked)) return;
    owned.forEach((radio, index) => {
      if (index === 0) radio.removeAttribute('tabindex');
      else radio.tabIndex = -1;
    });
  }

  return {onKeydown, restore, afterClear};
}
