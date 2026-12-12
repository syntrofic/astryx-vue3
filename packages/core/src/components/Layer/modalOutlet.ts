// Copyright (c) Meta Platforms, Inc. and affiliates.

'use client';

/**
 * @file modalOutlet.ts
 * @input The open Dialog and scrim BottomSheet `<dialog>` elements
 * @output Exports useModalOutlet (a modal supplies its outlet, and withdraws
 *   it through the ref it returns), useModalOutletWithoutRef (the same for a
 *   modal with no element for that ref),
 *   getActiveModalOutlet, subscribeModalOutlets (a global host follows the
 *   latest one), and notifyTopLayerEntry (a non-modal surface entered the
 *   top layer above the hosts)
 * @position Private layer infrastructure; spec:AST-003 FR18
 *
 * A native modal makes everything outside it inert and paints over every
 * earlier top-layer element. A passive global host (ToastViewport) therefore
 * has to live in the DOM of the latest open modal to stay visible and
 * operable. The registry is module-level because the top layer is
 * document-wide: a host rendered in a separate React root (the useToast
 * fallback) must see modals rendered by the app. Listeners run synchronously,
 * so a host can leave a modal before React removes it from the document.
 *
 * A non-modal top-layer surface (a `popover="manual"` host shown by
 * `showPopover()`, such as a `hasScrim={false}` BottomSheet) blocks nothing,
 * so it is not an outlet, but it still enters the top layer above the hosts
 * shown before it. It announces the entry here, and a host re-enters the top
 * layer in place so it paints above the surface again.
 *
 * SYNC: When modified, update:
 * - /packages/core/src/Toast/ToastViewport.modalHost.test.tsx
 * - /docs/architecture/layer-runtime.md
 */

import {onBeforeUnmount, watch, type Ref} from 'vue';
import {sharedState} from '../../utils/sharedRealm';

// Every copy of Core on the page shares these outlets. The top layer is one
// per document, so a swizzled modal and a package modal order as one.
const modalState = sharedState('vue/layer/modal-outlet/state', 1, () => ({
  outlets: [] as HTMLDialogElement[],
  // Outlets whose order among themselves is decided by their caller (a stack of
  // bottom sheets), keyed by that caller's group. Reordering stays inside the
  // group: such an outlet never moves above an outlet of another group supplied
  // later (a Dialog opened from a sheet).
  outletGroups: new WeakMap<HTMLDialogElement, string>(),
  listeners: new Set<(change: ModalOutletChange) => void>(),
}));

/**
 * Why a host is told to place itself: `outlet` when the latest open modal
 * may have changed (the host moves into it or back out), `entry` when a
 * non-modal surface entered the top layer above the host (the host stays
 * where it is and re-enters the top layer).
 */
export type ModalOutletChange = 'outlet' | 'entry';

function notify(change: ModalOutletChange): void {
  for (const listener of modalState.listeners) {
    listener(change);
  }
}

/**
 * Supply an outlet. The latest goes on top. One re-supplied beneath its
 * group's top — a covered switcher flow whose level became a new dialog on a
 * step change made from code, while a sheet stays on top of it — goes
 * directly beneath that top, so the sheet on top stays the latest outlet and
 * a toast raised from it still lands there, not in the covered, inert step.
 */
function addOutlet(element: HTMLDialogElement, beneathGroupTop: boolean): void {
  const index = modalState.outlets.indexOf(element);
  if (index !== -1) {
    modalState.outlets.splice(index, 1);
  }
  const group = modalState.outletGroups.get(element);
  if (beneathGroupTop && group != null) {
    for (let other = modalState.outlets.length - 1; other >= 0; other -= 1) {
      if (modalState.outletGroups.get(modalState.outlets[other]!) === group) {
        modalState.outlets.splice(other, 0, element);
        notify('outlet');
        return;
      }
    }
  }
  modalState.outlets.push(element);
  notify('outlet');
}

function removeOutlet(element: HTMLDialogElement): void {
  const index = modalState.outlets.indexOf(element);
  if (index === -1) {
    return;
  }
  modalState.outlets.splice(index, 1);
  modalState.outletGroups.delete(element);
  notify('outlet');
}

/**
 * Move `element` to the top of its own group: directly above the highest
 * outlet of the same group, and never above an outlet of another group that
 * was supplied later. A sheet revealed beneath an open Dialog stays beneath
 * the Dialog; a sheet re-shown by its stack stays beneath everything that is
 * not a sheet.
 */
function raiseWithinGroup(element: HTMLDialogElement): void {
  const group = modalState.outletGroups.get(element);
  const index = modalState.outlets.indexOf(element);
  if (group == null || index === -1) {
    return;
  }
  let target = modalState.outlets.length;
  for (let other = modalState.outlets.length - 1; other > index; other -= 1) {
    if (modalState.outletGroups.get(modalState.outlets[other]!) !== group) {
      target = other;
    } else {
      break;
    }
  }
  // Nothing of another group sits above the group's top: go to the end.
  // Otherwise land just beneath the lowest foreign outlet above us.
  if (target - 1 === index) {
    return;
  }
  modalState.outlets.splice(index, 1);
  modalState.outlets.splice(target - 1, 0, element);
  notify('outlet');
}

/** The latest open native modal, or null when none is open. */
export function getActiveModalOutlet(ownerDocument?: Document): HTMLDialogElement | null {
  if (!ownerDocument) return modalState.outlets.at(-1) ?? null;
  for (let index = modalState.outlets.length - 1; index >= 0; index -= 1) {
    const dialog = modalState.outlets[index];
    if (dialog?.ownerDocument === ownerDocument && dialog.open && dialog.isConnected) {
      return dialog;
    }
  }
  return null;
}

/**
 * Call `listener` whenever the latest open native modal may have changed
 * (`'outlet'`), or a non-modal surface entered the top layer (`'entry'`).
 */
export function subscribeModalOutlets(
  listener: (change: ModalOutletChange) => void,
): () => void {
  modalState.listeners.add(listener);
  return () => {
    modalState.listeners.delete(listener);
  };
}

/**
 * A surface was just shown into the top layer above the global hosts: a
 * non-modal surface shown (`showPopover()` on a `popover="manual"` host), or
 * a modal dialog closed and shown again by a stack keeping its order, which
 * carries the host inside it back above the host's own popover. Global hosts
 * re-enter the top layer so they paint above it, as they do above a modal
 * that just opened.
 */
export function notifyTopLayerEntry(): void {
  notify('entry');
}


/** Register the dialog after native presentation and withdraw it before unmount. */
export function useModalOutlet(
  dialog: Ref<HTMLDialogElement | null>,
  isActive: () => boolean,
  isLatest: () => boolean = () => true,
  group?: string,
): void {
  let supplied: HTMLDialogElement | null = null;
  let releaseCloseListener: (() => void) | undefined;

  function withdraw(): void {
    releaseCloseListener?.();
    releaseCloseListener = undefined;
    if (supplied) removeOutlet(supplied);
    supplied = null;
  }

  watch(
    () => [dialog.value, isActive()] as const,
    ([element, active]) => {
      const isResupply = supplied != null;
      withdraw();
      if (!active || !element?.open) return;

      supplied = element;
      if (group != null) modalState.outletGroups.set(element, group);
      const handleClose = () => {
        if (!element.open && supplied === element) withdraw();
      };
      element.addEventListener('close', handleClose);
      releaseCloseListener = () => element.removeEventListener('close', handleClose);
      addOutlet(element, isResupply && !isLatest());
    },
    {flush: 'post', immediate: true},
  );
  watch(isLatest, latest => {
    if (latest && supplied) raiseWithinGroup(supplied);
  }, {flush: 'post'});
  onBeforeUnmount(withdraw);
}
