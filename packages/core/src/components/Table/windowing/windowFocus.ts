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

/** 焦点解析结果：保持当前岛不变（不更新也不清除）。 */
export const PRESERVE_WINDOW_FOCUS: unique symbol = Symbol('table-window-focus-preserve');

export interface WindowFocusLocation {
  /** 焦点目标在容器内（flat tree）。 */
  inside: boolean;
  /** 焦点在容器外的 Layer 里时，容器内打开该 Layer 的元素（可解析时）。 */
  owner: Element | undefined;
  /** 焦点目标在容器外的某个 Layer root 里（不管所有权是否可解析）。 */
  inLayer: boolean;
}

export type WindowFocusResolver<Key> = (
  target: Element,
  container: HTMLElement,
  location: WindowFocusLocation,
) => Key | undefined | typeof PRESERVE_WINDOW_FOCUS;

/** Native focus events across a Vue Teleport need explicit Layer anchor ownership. */
function subscribeWindowFocus<Key>(
  container: HTMLElement,
  resolve: WindowFocusResolver<Key>,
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
    const inside = containsAlongFlatTree(container, target);
    const owner = inside ? undefined : findLayerAnchor(container, target);
    const inLayer =
      !inside && owner == null &&
      isHTMLElement(closestAlongFlatTree(target, '[data-astryx-layer-root]'));
    const key = resolve(target, container, {inside, owner, inLayer});
    if (key === PRESERVE_WINDOW_FOCUS) return;
    update(key, target);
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
  resolve: WindowFocusResolver<Key>;
}

/** Keep the focused row or column mounted and hand off focus when its key is removed. */
export function useWindowFocusIsland<Key>({active, keys, container, viewport, resolve}: WindowFocusOptions<Key>) {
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
    onCleanup(subscribeWindowFocus(element, resolve, (key, target) => {
      focused.value = key;
      note = key === undefined ? null : noteFocusWithin(isHTMLElement(target) ? target : element) ?? note;
    }));
  }, {flush: 'post', immediate: true});

  watch([viewport, active], ([element, enabled], _, onCleanup) => {
    if (element && enabled) onCleanup(trackInteractionModalityIn(element.ownerDocument));
  }, {flush: 'post', immediate: true});

  return focusedIndex;
}
