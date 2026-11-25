// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, shallowRef, toValue, watchPostEffect, type MaybeRefOrGetter, type Ref} from 'vue';
import {observeContent} from '../../composables/sharedMutationObserver';
import {observeResize} from '../../utils/sharedResizeObserver';

export function useMenuOverflow(
  menu: Readonly<Ref<HTMLElement | null>>,
  content: MaybeRefOrGetter<unknown>,
  open: MaybeRefOrGetter<boolean>,
  expected?: MaybeRefOrGetter<boolean | undefined>,
) {
  const measured = shallowRef<{content: unknown; overflow: boolean} | null>(null);
  watchPostEffect(onCleanup => {
    const element = menu.value;
    if (!element || !toValue(open)) return;
    const identity = toValue(content);
    const measure = () => {
      const overflow = element.scrollHeight > element.clientHeight + 1;
      if (measured.value?.overflow !== overflow || !Object.is(measured.value.content, identity)) {
        measured.value = {content: identity, overflow};
      }
    };
    measure();
    const releaseResize = observeResize(element, measure);
    const releaseMutation = observeContent(element, measure);
    const window = element.ownerDocument.defaultView;
    element.addEventListener('load', measure, true);
    window?.addEventListener('resize', measure);
    window?.visualViewport?.addEventListener('resize', measure);
    onCleanup(() => {
      releaseResize();
      releaseMutation();
      element.removeEventListener('load', measure, true);
      window?.removeEventListener('resize', measure);
      window?.visualViewport?.removeEventListener('resize', measure);
    });
  });

  return computed(() => {
    const guess = toValue(expected);
    return guess === undefined || Object.is(measured.value?.content, toValue(content))
      ? measured.value?.overflow ?? guess ?? false
      : guess;
  });
}
