// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Core 0.7.23 utils/useFocusAcrossSwap.ts.
import {getCurrentScope, onScopeDispose} from 'vue';
import {isHTMLElement} from '../composables/nodeType';
import {mergeRefs, type VueRef} from '../composables/useMergedRefs';
import {isFocusUnclaimed, ownsFocus} from './focusReturn';

function wasHidden(node: HTMLElement): boolean {
  for (let ancestor: HTMLElement | null = node; ancestor; ancestor = ancestor.parentElement) {
    if (ancestor.style.display === 'none') return true;
  }
  return false;
}

export function focusTargetWithin(rootSelector: string): (node: HTMLElement) => HTMLElement | null {
  return node => {
    const root = node.closest(rootSelector);
    const control = node.closest<HTMLElement>('a,button,[role="link"],[role="button"],[tabindex]');
    return control && root?.contains(control) ? control : null;
  };
}

/**
 * Callback-ref version used by Lab. A Vue function ref receives null on
 * detach. A manual caller may also invoke the returned cleanup.
 */
export function useFocusAcrossSwap<T extends HTMLElement>(
  ref?: VueRef<T>,
  {getFocusTarget, getFallbackTarget}: {
    getFocusTarget?: (node: T) => HTMLElement | null;
    getFallbackTarget?: () => HTMLElement | null;
  } = {},
): (node: T | null) => (() => void) | undefined {
  let outgoing: {target: HTMLElement; source: T} | null = null;
  let disposed = false;
  const handoff = (target: HTMLElement | null) => {
    const previous = outgoing;
    outgoing = null;
    if (previous && target?.isConnected && previous.target !== target &&
        !previous.target.isConnected && !wasHidden(previous.source) && isFocusUnclaimed(target)) {
      target.focus({preventScroll: true});
    }
  };
  const attach = mergeRefs<T>(node => {
    if (node == null || disposed) return;
    const resolved = getFocusTarget ? getFocusTarget(node) : node;
    const target = isHTMLElement(resolved) && typeof resolved.focus === 'function' ? resolved : null;
    const measuring = () => isHTMLElement(node) &&
      node.closest('[data-astryx-measure-copy], .astryx-overflow-list__measure-container') != null;
    if (!measuring()) handoff(target);
    return () => {
      if (disposed || measuring()) return;
      const old = target && ownsFocus(target) ? {target, source: node} : null;
      outgoing = old;
      if (old) queueMicrotask(() => {
        if (outgoing === old) handoff(getFallbackTarget?.() ?? null);
      });
    };
  }, ref);
  if (getCurrentScope()) onScopeDispose(() => {
    disposed = true;
    outgoing = null;
    attach(null);
  });
  return attach;
}
