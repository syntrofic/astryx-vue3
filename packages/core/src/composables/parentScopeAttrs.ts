// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file parentScopeAttrs.ts
 * @output useParentScopeAttrs(): the caller's `<style scoped>` attribute(s) for
 *   a component's primary element.
 * @position Composable for components whose template has more than one root
 *   (the element plus a sibling Tooltip/Layer). Vue only copies a parent's
 *   scope id onto a single-root child, so `<Text class="x">` styled from a
 *   scoped parent would silently lose `.x {…}`. Binding these attributes on
 *   the primary element restores the single-root behavior.
 */
import {getCurrentInstance, type ComponentInternalInstance} from 'vue';

export function useParentScopeAttrs(): Readonly<Record<string, ''>> {
  const instance = getCurrentInstance();
  const attrs: Record<string, ''> = {};
  let current: ComponentInternalInstance | null = instance;
  while (current != null) {
    const {vnode} = current;
    if (vnode.scopeId) attrs[vnode.scopeId] = '';
    // Slotted content: Vue records the `-s` slot scope ids on the vnode at mount (internal field).
    for (const id of (vnode as {slotScopeIds?: string[] | null}).slotScopeIds ?? []) attrs[id] = '';
    // A component that is its parent's root also carries the parent's caller
    // scope (Vue does the same walk for single-root components).
    const parent: ComponentInternalInstance | null = current.parent;
    if (parent == null || parent.subTree !== vnode) break;
    current = parent;
  }
  return attrs;
}
