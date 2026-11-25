// Copyright (c) Meta Platforms, Inc. and affiliates.

import {shallowRef, watch} from 'vue';
import {useCompactDefinition} from '../../theme/useTheme';
import type {DropdownMenuDrillIn} from './menuContext';

export function useMenuDrillIn(isOpen: () => boolean, getAnchor: () => HTMLElement | null) {
  const compactDefinition = useCompactDefinition();
  const compactTouch = shallowRef(false);
  const views = shallowRef<string[]>([]);
  const host = shallowRef<HTMLElement | null>(null);
  watch(isOpen, open => {
    if (open) {
      const anchor = getAnchor();
      const view = anchor?.ownerDocument.defaultView ?? (typeof window === 'undefined' ? null : window);
      compactTouch.value = view?.matchMedia?.(compactDefinition.value.coarsePointerQuery).matches ?? false;
    } else {
      views.value = [];
    }
  }, {flush: 'sync', immediate: true});
  const drillIn: DropdownMenuDrillIn = {
    get isCompactTouch() { return compactTouch.value; },
    get viewStack() { return views.value; },
    get host() { return host.value; },
    push(id) {
      if (!views.value.includes(id)) views.value = [...views.value, id];
    },
    pop() {
      views.value = views.value.slice(0, -1);
    },
  };
  return {
    drillIn,
    setHost(element: HTMLElement | null) { host.value = element; },
  };
}
