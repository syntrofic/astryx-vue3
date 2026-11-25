// Copyright (c) Meta Platforms, Inc. and affiliates.

import {onBeforeUnmount, watch, type Ref} from 'vue';
import {deepActiveElement} from '../../composables/flatTree';
import {isHTMLElement, isShownAsPopover} from '../../composables/nodeType';
import {prepareFocusReturnOnRemoval} from '../../utils/focusReturn';
import {holdEntranceInput} from '../Layer/holdEntranceInput';
import {notifyTopLayerEntry} from '../Layer/modalOutlet';
import {runPopoverOperation} from '../Layer/popoverOperations';

export const DRAWER_RENDERED_CLASS = 'astryx-drawer--rendered';
const EXIT_BACKSTOP_BUFFER_MS = 50;
const EXIT_FALLBACK_MS = 250;

interface Presence {
  dialog: HTMLDialogElement;
  modal: boolean;
  opener: HTMLElement | null;
  repairFocus: (opener: Element | null) => void;
}

function hostIsOpen(dialog: HTMLDialogElement, modal: boolean): boolean {
  return dialog.open || (!modal && isShownAsPopover(dialog));
}

function showHost(dialog: HTMLDialogElement, modal: boolean): void {
  if (modal && typeof dialog.showModal === 'function') {
    dialog.showModal();
    notifyTopLayerEntry();
  } else if (!modal && typeof dialog.showPopover === 'function') {
    runPopoverOperation(dialog.ownerDocument, () => dialog.showPopover());
    notifyTopLayerEntry();
  } else if (typeof dialog.show === 'function') {
    dialog.show();
  } else {
    dialog.setAttribute('open', '');
  }
}

/** A manual popover owes the native dialog's close event. */
function hideHost({dialog, modal}: Presence): boolean {
  if (!modal && typeof dialog.hidePopover === 'function' && isShownAsPopover(dialog)) {
    runPopoverOperation(dialog.ownerDocument, () => dialog.hidePopover());
    return true;
  }
  if (dialog.open && typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
  return false;
}

function dispatchClose(dialog: HTMLDialogElement): void {
  const EventConstructor = dialog.ownerDocument.defaultView?.Event ?? Event;
  dialog.dispatchEvent(new EventConstructor('close'));
}

function times(value: string): (number | null)[] {
  return value.split(',').map(part => {
    const match = /^(-?(?:\d+\.?\d*|\.\d+))(ms|s)$/u.exec(part.trim());
    return match ? Number(match[1]) * (match[2] === 's' ? 1000 : 1) : null;
  });
}

function transformTransitionMs(element: HTMLElement): number | null {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  if (!style) return null;
  const durations = times(style.transitionDuration);
  const delays = times(style.transitionDelay);
  if (durations.includes(null) || delays.includes(null)) return null;
  return style.transitionProperty.split(',').reduce((longest, entry, index) => {
    const property = entry.trim();
    if (property !== 'transform' && property !== 'all') return longest;
    return Math.max(longest, (durations[index % durations.length] ?? 0) + (delays[index % delays.length] ?? 0));
  }, 0);
}

function waitForExit(dialog: HTMLDialogElement, complete: () => void): () => void {
  function cancel(): void {
    clearTimeout(timer);
    dialog.removeEventListener('transitionend', onTransition);
    dialog.removeEventListener('transitioncancel', onTransition);
  }
  function finish(): void {
    cancel();
    complete();
  }
  function onTransition(event: TransitionEvent): void {
    if (event.target === dialog && event.propertyName === 'transform') finish();
  }
  const timer = setTimeout(finish, (transformTransitionMs(dialog) ?? EXIT_FALLBACK_MS) + EXIT_BACKSTOP_BUFFER_MS);
  dialog.addEventListener('transitionend', onTransition);
  dialog.addEventListener('transitioncancel', onTransition);
  return cancel;
}

export function useDrawerDialogPresence(
  dialogRef: Readonly<Ref<HTMLDialogElement | null>>,
  isOpen: () => boolean,
  isModal: () => boolean,
  rendered: Ref<boolean>,
): void {
  let presence: Presence | null = null;
  let cancelExit: (() => void) | undefined;
  let releaseEntrance: (() => void) | null = null;

  watch(isOpen, open => { if (open) rendered.value = true; }, {flush: 'sync', immediate: true});

  function finish(current: Presence): void {
    if (presence !== current) return;
    presence = null;
    const owesClose = hideHost(current);
    // Stop painting in this task, before focus can force a layout outside the top layer.
    current.dialog.classList.remove(DRAWER_RENDERED_CLASS);
    rendered.value = false;
    if (current.opener?.isConnected) current.opener.focus({preventScroll: true});
    if (owesClose) dispatchClose(current.dialog);
  }

  watch([dialogRef, isOpen, isModal], ([dialog, open, modal]) => {
    if (open && dialog) {
      const interruptedExit = cancelExit != null;
      cancelExit?.();
      cancelExit = undefined;
      if (presence?.dialog === dialog && presence.modal === modal && hostIsOpen(dialog, modal)) {
        if (interruptedExit) releaseEntrance = holdEntranceInput(dialog, {isModal: modal});
        return;
      }

      const owner = dialog.ownerDocument;
      const focusDoc = owner.hasFocus() || typeof document === 'undefined' ? owner : document;
      const active = deepActiveElement(focusDoc);
      const isOpener = isHTMLElement(active) && active !== focusDoc.body && !dialog.contains(active);
      const opener = presence ? presence.opener : isOpener ? active : null;
      if (presence) hideHost(presence);
      releaseEntrance?.();
      presence = {dialog, modal, opener, repairFocus: prepareFocusReturnOnRemoval(dialog)};
      if (!hostIsOpen(dialog, modal)) {
        showHost(dialog, modal);
        dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
      }
      releaseEntrance = holdEntranceInput(dialog, {isModal: modal});
    } else if (presence && !cancelExit) {
      releaseEntrance?.();
      releaseEntrance = null;
      const current = presence;
      if (!hostIsOpen(current.dialog, current.modal)) {
        finish(current);
        return;
      }
      cancelExit = waitForExit(current.dialog, () => {
        cancelExit = undefined;
        finish(current);
      });
    }
  }, {flush: 'post'});

  onBeforeUnmount(() => {
    cancelExit?.();
    releaseEntrance?.();
    const current = presence;
    presence = null;
    if (!current) return;
    if (hideHost(current)) dispatchClose(current.dialog);
    current.repairFocus(current.opener);
  });
}
