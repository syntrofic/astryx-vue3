// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, onBeforeUpdate, onUpdated, shallowRef} from 'vue';
import {Button} from '../Button';
import {moveFocusLeftBehind, noteFocusWithin, type FocusWithin} from '../../utils/focusReturn';

/** Keeps focus when the page control's link and button DOM elements swap. */
export const PaginationButton = defineComponent({
  name: 'AstryxPaginationButton',
  inheritAttrs: false,
  setup(_props, {attrs, slots}) {
    const button = shallowRef<{el?: HTMLElement | null} | null>(null);
    const setButton = (instance: unknown) => {
      button.value = instance as {el?: HTMLElement | null} | null;
    };
    let focused: FocusWithin | null = null;
    onBeforeUpdate(() => {
      const element = button.value?.el;
      const note = noteFocusWithin(element);
      focused = note?.element === element ? note : null;
    });
    onUpdated(() => {
      const note = focused;
      focused = null;
      if (!note || note.element.isConnected) return;
      moveFocusLeftBehind(note, button.value?.el, null, {preventScroll: true});
    });
    return () => h(Button, {...attrs, ref: setButton} as never, slots);
  },
});
