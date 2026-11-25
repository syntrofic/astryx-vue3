// Copyright (c) Meta Platforms, Inc. and affiliates.
import {shallowRef, watch, type Ref} from 'vue';

/** Wait for the root content-box measurement before rendering chart geometry. */
export function useChartContainerWidth(container: Readonly<Ref<HTMLElement | null>>): Readonly<Ref<number>> {
  const width = shallowRef(0);
  watch(container, (element, _previous, cleanup) => {
    width.value = 0;
    if (!element) return;
    const Observer = element.ownerDocument.defaultView?.ResizeObserver ?? globalThis.ResizeObserver;
    if (!Observer) {
      width.value = element.clientWidth;
      return;
    }
    const observer = new Observer(([entry]) => {
      if (entry && container.value === element) width.value = entry.contentRect.width;
    });
    observer.observe(element);
    cleanup(() => observer.disconnect());
  }, {flush: 'post'});
  return width;
}
