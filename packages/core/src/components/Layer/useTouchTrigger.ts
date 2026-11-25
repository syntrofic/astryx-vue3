// Copyright (c) Meta Platforms, Inc. and affiliates.

import {onScopeDispose, ref, toValue, watch, type MaybeRefOrGetter, type Ref} from 'vue';
import {findTextEntryControl} from '../../composables/keyboardHeight';
import {isElement} from '../../composables/nodeType';
import {matchesInteractiveSelectors} from '../../composables/useClickableContainer';
import {isTextEntrySincePointer, useInteractionModalityTrackingFor} from '../../utils/interactionModality';
import {isDisabledControl as isDisabledAction} from '../../utils/pressDisabled';
import {noteOutsideDismissal} from './outsidePress';

export type LayerTouchTrigger = 'auto' | 'tap' | 'none';

/**
 * ARIA roles that make an element do something when activated. An explicit
 * role wins over the tag: `<button role="presentation">` is scenery, and a
 * `<span role="button">` is a real control.
 */
const ACTION_ROLES = new Set([
  'button',
  'checkbox',
  'combobox',
  'link',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'option',
  'radio',
  'searchbox',
  'slider',
  'spinbutton',
  'switch',
  'tab',
  'textbox',
]);

/**
 * Whether activating this element does something other than reveal the layer.
 *
 * Deliberately narrower than "focusable": the wrapper a text-only Tooltip
 * renders carries `tabindex=0` so keyboard users can reach the hint, and it
 * still performs no action.
 *
 * True only decides that the layer stays shut — the tap itself is never
 * swallowed. Nothing here calls `preventDefault` or `stopPropagation`, so an
 * inert trigger that happens to carry its own `onClick` (a `<div onClick>`
 * with no role) gets both: the layer opens and the handler runs.
 */
export function isActionTrigger(element: HTMLElement): boolean {
  // A disabled control performs no action: its tap is free to open the layer
  // that explains why it is disabled.
  if (isDisabledAction(element)) {
    return false;
  }
  const role = element.getAttribute('role');
  if (role != null && role !== '') {
    return ACTION_ROLES.has(role);
  }

  switch (element.tagName) {
    case 'LABEL': {
      // A label acts by operating its control, so a label for a disabled one
      // performs none.
      const control = (element as HTMLLabelElement).control;
      return control == null || !isDisabledAction(control);
    }
    case 'BUTTON':
    case 'INPUT':
    case 'SELECT':
    case 'SUMMARY':
    case 'TEXTAREA':
      return true;
    case 'A':
    case 'AREA':
      return element.hasAttribute('href');
    default:
      return isEditable(element);
  }
}

/**
 * Whether this element takes a tap itself, as a disabled control does: an
 * `aria-disabled` (or `:disabled`) control, or a label for one.
 */
function isDisabledTarget(element: Element): boolean {
  if (isDisabledAction(element)) {
    return true;
  }
  if (element.tagName === 'LABEL') {
    const control = (element as HTMLLabelElement).control;
    return control != null && isDisabledAction(control);
  }
  return false;
}

/**
 * Whether a tap landed in a disabled control: walking out from the tapped
 * element on the clickable containers' own walk (`innermostInteractive`),
 * with labels counted, the innermost interactive element is an
 * `aria-disabled` control or a label for a disabled control. That element
 * takes the tap: the layer opens with its reason, and nothing activates.
 * Every other tap is left to the trigger (`isActionTrigger`).
 */
export function tapLandsOnDisabledControl(tapped: Element): boolean {
  for (let element: Element | null = tapped; element; element = element.parentElement) {
    if (matchesInteractiveSelectors(element) || element.tagName === 'LABEL' || isDisabledAction(element)) {
      return isDisabledTarget(element);
    }
  }
  return false;
}

/**
 * Whether typing into this element edits it. Reads the attribute as well as
 * the property: jsdom does not implement `isContentEditable`, and an editor
 * that is an action in the browser must not be inert under test.
 */
function isEditable(element: HTMLElement): boolean {
  if (element.isContentEditable === true) {
    return true;
  }
  const attribute = element.getAttribute('contenteditable');
  return attribute != null && attribute !== 'false';
}

export interface UseTouchTriggerOptions {
  touchTrigger: LayerTouchTrigger;
  isEnabled: boolean;
  isControlled: boolean;
  isOpen: boolean;
  layerId: string;
  triggerRef: Readonly<Ref<HTMLElement | null>>;
  show: () => void;
  hide: () => void;
}

export interface UseTouchTriggerReturn {
  isTouchPointerRef: Readonly<Ref<boolean>>;
  isTouchInteraction: () => boolean;
  handlePointerEnter: (event: PointerEvent) => void;
  handlePointerDown: (event: PointerEvent) => boolean;
  clearTapOpen: () => void;
}

export function useTouchTrigger(options: MaybeRefOrGetter<UseTouchTriggerOptions>): UseTouchTriggerReturn {
  const {isTouchPointerRef, isTouchInteraction, handlePointerEnter, handlePointerDown, clearTapOpen} =
    useTouchTriggerInternal(options);
  return {isTouchPointerRef, isTouchInteraction, handlePointerEnter, handlePointerDown, clearTapOpen};
}

/** Shared by Tooltip and HoverCard, which wait for the browser's committed tap. */
export function useTouchTriggerInternal(
  input: MaybeRefOrGetter<UseTouchTriggerOptions>,
  onReleaseInLayer?: () => void,
  isTextEntryTapIgnored = false,
) {
  const options = () => toValue(input);
  const isTouchPointerRef = ref(false);
  let clearPress: (() => void) | undefined;
  let clearOutside: (() => void) | undefined;

  function clearTapOpen(): void {
    clearOutside?.();
    clearOutside = undefined;
  }

  function armOutsideDismiss(): void {
    if (clearOutside) return;
    const ownerDocument = options().triggerRef.value?.ownerDocument;
    if (!ownerDocument) return;
    const own: Document = ownerDocument;
    const documents = typeof document === 'undefined' || own === document ? [own] : [document, own];

    function onPointerEnd(event: PointerEvent): void {
      const {layerId, triggerRef, hide} = options();
      const target = event.target;
      if (isElement(target)) {
        if (event.type === 'pointerup' && triggerRef.value?.contains(target)) return;
        if (documents.some(doc => doc.getElementById(layerId)?.contains(target))) {
          if (event.type === 'pointerup') onReleaseInLayer?.();
          return;
        }
      }
      const doc = isElement(target) ? target.ownerDocument : own;
      noteOutsideDismissal(doc);
      clearTapOpen();
      hide();
    }

    for (const doc of documents) {
      doc.addEventListener('pointerup', onPointerEnd, true);
      doc.addEventListener('pointercancel', onPointerEnd, true);
    }
    clearOutside = () => {
      for (const doc of documents) {
        doc.removeEventListener('pointerup', onPointerEnd, true);
        doc.removeEventListener('pointercancel', onPointerEnd, true);
      }
    };
  }

  function answerTap(event: Event | null): void {
    const {isControlled, isEnabled, isOpen, hide, show, touchTrigger, triggerRef} = options();
    if (isControlled) return;
    const trigger = triggerRef.value;
    const tapped = isElement(event?.target) ? event.target : null;
    const tappedDisabled = tapped != null && tapLandsOnDisabledControl(tapped);
    if (isTextEntryTapIgnored && tapped && trigger && !tappedDisabled) {
      const field = findTextEntryControl(tapped, trigger);
      if (field && field !== trigger) return;
    }
    const allowsTap = touchTrigger === 'tap'
      || (touchTrigger === 'auto' && (tappedDisabled || !trigger || !isActionTrigger(trigger)));
    if (!allowsTap || !isEnabled || isOpen || clearOutside) {
      clearTapOpen();
      hide();
      return;
    }
    armOutsideDismiss();
    show();
  }

  function handlePointerEnter(event: PointerEvent): void {
    isTouchPointerRef.value = event.pointerType === 'touch';
  }

  function handlePointerDown(event: PointerEvent): boolean {
    clearPress?.();
    const isTouch = event.pointerType === 'touch' || event.pointerType === 'pen';
    isTouchPointerRef.value = isTouch;
    if (!isTouch || options().isControlled) return false;
    const trigger = isElement(event.currentTarget) ? event.currentTarget : options().triggerRef.value;
    if (!trigger || event.isPrimary === false) return true;
    const doc = trigger.ownerDocument;
    let deadline: ReturnType<typeof setTimeout> | undefined;

    function clear(): void {
      clearTimeout(deadline);
      trigger?.removeEventListener('click', click, true);
      doc.removeEventListener('pointercancel', cancel, true);
      doc.removeEventListener('pointerup', release, true);
      if (clearPress === clear) clearPress = undefined;
    }
    function click(tapEvent: Event): void {
      if ((tapEvent as MouseEvent).detail === 0) return;
      clear();
      answerTap(tapEvent);
    }
    function cancel(pointer: PointerEvent): void {
      if (pointer.pointerId === event.pointerId) clear();
    }
    function release(pointer: PointerEvent): void {
      if (pointer.pointerId !== event.pointerId) return;
      clearTimeout(deadline);
      deadline = setTimeout(clear, 400);
    }

    trigger.addEventListener('click', click, true);
    doc.addEventListener('pointercancel', cancel, true);
    doc.addEventListener('pointerup', release, true);
    clearPress = clear;
    return true;
  }

  useInteractionModalityTrackingFor(() => options().triggerRef.value);
  watch(() => options().isOpen, (open, wasOpen) => {
    if (wasOpen && !open) clearTapOpen();
  }, {flush: 'sync'});
  onScopeDispose(() => {
    clearPress?.();
    clearTapOpen();
  });

  return {
    isTouchPointerRef,
    isTouchInteraction: () => isTouchPointerRef.value && isTextEntrySincePointer(options().triggerRef.value),
    handlePointerEnter,
    handlePointerDown,
    clearTapOpen,
    armOutsideDismiss,
    answerTap,
    isTapOpen: () => clearOutside != null,
  };
}
