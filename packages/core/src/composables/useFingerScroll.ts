import {onMounted, toValue, watch, type MaybeRefOrGetter} from 'vue';
import {isFingerScroll, watchFingerScrolls} from './gestures/fingerScroll';
import {getGestureHost} from './gestures/useGestureHost';
import {isDocument} from './nodeType';

export interface UseFingerScrollOptions {
  onEnd?: () => void;
}

export function useFingerScroll(
  scroller: MaybeRefOrGetter<Element | Document | null>,
  options: MaybeRefOrGetter<UseFingerScrollOptions> = {},
): (at?: number) => boolean {
  let watched: Element | Document | null = null;
  function hostOf(node: Element | Document) {
    return getGestureHost(isDocument(node) ? node : node.ownerDocument);
  }

  onMounted(() => {
    watch(() => toValue(scroller), (node, _, onCleanup) => {
      if (!node) return;
      watched = node;
      const stop = watchFingerScrolls(hostOf(node), node, () => toValue(options).onEnd?.());
      onCleanup(() => {
        stop();
        watched = null;
      });
    }, {immediate: true, flush: 'post'});
  });

  return at => watched !== null && isFingerScroll(hostOf(watched), watched, at);
}
