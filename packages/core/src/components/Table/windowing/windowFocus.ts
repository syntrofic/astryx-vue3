// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, shallowRef, watch, type Ref} from 'vue';
import {closestAlongFlatTree, containsAlongFlatTree, deepActiveElementFor} from '../../../composables/flatTree';
import {isElement, isHTMLElement, isShadowRoot} from '../../../composables/nodeType';
import {moveFocusLeftBehind, noteFocusWithin, type FocusWithin} from '../../../utils/focusReturn';
import {trackInteractionModalityIn} from '../../../utils/interactionModality';
import {readAnchorNames} from '../../Layer/layerAnchorName';

/** Finds the in-table element that opened a focusable Layer rendered outside it. */
function findLayerAnchor(container: HTMLElement, target: Element): Element | undefined {
  const layer = closestAlongFlatTree(target, '[data-astryx-layer-root]');
  if (!isHTMLElement(layer) || containsAlongFlatTree(container, layer)) return undefined;
  const anchorName = layer.style.getPropertyValue('position-anchor');
  for (const trigger of container.querySelectorAll<HTMLElement>('[style], [aria-controls], [popovertarget]')) {
    if ((anchorName && readAnchorNames(trigger).includes(anchorName)) ||
        (layer.id && (
          trigger.getAttribute('aria-controls')?.split(/\s+/).includes(layer.id) ||
          trigger.getAttribute('popovertarget') === layer.id
        ))) return trigger;
  }
  return undefined;
}

/** Native focus events across a Vue Teleport need explicit Layer anchor ownership. */
function subscribeWindowFocus<Key>(
  container: HTMLElement,
  getKey: (target: Element) => Key | undefined,
  update: (key: Key | undefined, target?: Element) => void,
): () => void {
  const doc = container.ownerDocument;
  const root = container.getRootNode();
  const localRoot = isShadowRoot(root) ? root : null;
  const updateFromTarget = (target: EventTarget | null) => {
    if (!isElement(target)) {
      update(undefined);
      return;
    }
    const owner = containsAlongFlatTree(container, target) ? target : findLayerAnchor(container, target);
    update(owner ? getKey(owner) : undefined, target);
  };
  const onFocusIn = (event: Event) => updateFromTarget(event.composedPath()[0] ?? event.target);
  const onFocusOut = (event: Event) => {
    const related = (event as FocusEvent).relatedTarget;
    if (related != null) updateFromTarget(related);
    else queueMicrotask(() => {
      if (isAttached && doc.hasFocus()) updateFromTarget(deepActiveElementFor(container));
    });
  };
  let isAttached = true;
  doc.addEventListener('focusin', onFocusIn, true);
  doc.addEventListener('focusout', onFocusOut, true);
  localRoot?.addEventListener('focusin', onFocusIn, true);
  localRoot?.addEventListener('focusout', onFocusOut, true);
  updateFromTarget(deepActiveElementFor(container));
  return () => {
    isAttached = false;
    doc.removeEventListener('focusin', onFocusIn, true);
    doc.removeEventListener('focusout', onFocusOut, true);
    localRoot?.removeEventListener('focusin', onFocusIn, true);
    localRoot?.removeEventListener('focusout', onFocusOut, true);
  };
}

interface WindowFocusOptions<Key> {
  active: Readonly<Ref<boolean>>;
  keys: Readonly<Ref<readonly Key[]>>;
  container: Readonly<Ref<HTMLElement | null>>;
  viewport: Readonly<Ref<HTMLElement | null>>;
  getKey: (target: Element, container: HTMLElement) => Key | undefined;
}

/** Keep the focused row or column mounted and hand off focus when its key is removed. */
export function useWindowFocusIsland<Key>({active, keys, container, viewport, getKey}: WindowFocusOptions<Key>) {
  const focused = shallowRef<Key>();
  const indices = computed(() => new Map<Key, number>(active.value ? keys.value.map((key, index) => [key, index]) : []));
  const focusedIndex = computed(() => focused.value === undefined ? undefined : indices.value.get(focused.value));
  let note: FocusWithin | null = null;
  let pending: FocusWithin | null = null;

  watch(indices, indexByKey => {
    if (focused.value === undefined || indexByKey.has(focused.value)) return;
    pending = note;
    focused.value = undefined;
    note = null;
  }, {flush: 'pre'});
  watch(indices, () => {
    moveFocusLeftBehind(pending, viewport.value, null, {preventScroll: true});
    pending = null;
  }, {flush: 'post'});

  watch([container, active], ([element, enabled], _, onCleanup) => {
    focused.value = undefined;
    note = null;
    if (!element || !enabled) return;
    onCleanup(subscribeWindowFocus(element, target => getKey(target, element), (key, target) => {
      focused.value = key;
      note = key === undefined ? null : noteFocusWithin(isHTMLElement(target) ? target : element) ?? note;
    }));
  }, {flush: 'post', immediate: true});

  watch([viewport, active], ([element, enabled], _, onCleanup) => {
    if (element && enabled) onCleanup(trackInteractionModalityIn(element.ownerDocument));
  }, {flush: 'post', immediate: true});

  return focusedIndex;
}
