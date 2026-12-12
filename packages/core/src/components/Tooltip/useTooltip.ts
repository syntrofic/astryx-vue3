// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of @astryxdesign/core@0.7.23 Tooltip/useTooltip.tsx.

import {
  Comment, Fragment, Text, computed, defineComponent, h, inject, isVNode, onMounted, onScopeDispose, ref, shallowRef, toValue, watch,
  type ComputedRef, type MaybeRefOrGetter, type VNodeChild,
} from 'vue';
import {isHTMLElement, isNode} from '../../composables/nodeType';
import {NON_TEXT_INPUT_TYPES} from '../../composables/keyboardHeight';
import {useAnnounceRenderedText} from '../../composables/useAnnounceRenderedText';
import {getInteractionModality, trackInteractionModalityIn} from '../../utils/interactionModality';
import Layer from '../Layer/Layer.vue';
import {useLayerId} from '../Layer/layerId';
import {resolveAnchor} from '../Layer/resolveAnchor';
import type {MergedRefValue} from '../../composables/useMergedRefs';
import {useTouchTriggerInternal} from '../Layer/useTouchTrigger';
import {noteOutsideDismissal} from '../Layer/outsidePress';
import {getNodeText} from '../../utils/getNodeText';
import {DESCRIPTION_SUFFIX, TooltipDescribesContext, TooltipPresentInterestContext} from './tooltipPresentInterest';
import {isFocusOnTrigger} from './triggerFocus';
import type {
  LayerAlignment, LayerPlacement, TooltipFocusTrigger, TooltipOptions,
  TooltipReturn, TooltipTouchTrigger,
} from './Tooltip.types';

function hasComponent(node: VNodeChild): boolean {
  if (Array.isArray(node)) return node.some(hasComponent);
  if (!isVNode(node) || node.type === Text || node.type === Comment) return false;
  return typeof node.type !== 'string' && node.type !== Fragment
    ? true : hasComponent(node.children as VNodeChild);
}

// Keep component content out of the server span. A nested block could otherwise
// close an enclosing paragraph during HTML parsing and break hydration.
const TooltipDescription = defineComponent({
  name: 'TooltipDescription',
  props: {content: {type: null}, id: String},
  setup(props) {
    const mounted = ref(false);
    onMounted(() => { mounted.value = true; });
    return () => {
      const content = props.content as VNodeChild;
      const body = hasComponent(content)
        ? (mounted.value ? [content] : []) : getNodeText(content);
      return h('span', {id: props.id, hidden: true, 'data-astryx-tooltip-description': ''}, body);
    };
  },
});

export const HOVER_BRIDGE_DELAY = 100;

export interface UseTooltipInternalOptions extends TooltipOptions {
  open?: MaybeRefOrGetter<boolean | undefined>;
  id?: MaybeRefOrGetter<string | undefined>;
  describes?: MaybeRefOrGetter<boolean>;
}

export interface UseTooltipInternalReturn extends TooltipReturn {
  isOpen: boolean;
  isOpenRef: ComputedRef<boolean>;
  placementRef: ComputedRef<LayerPlacement>;
  alignmentRef: ComputedRef<LayerAlignment>;
  focusTriggerRef: ComputedRef<TooltipFocusTrigger>;
  touchTriggerRef: ComputedRef<TooltipTouchTrigger>;
  isEnabledRef: ComputedRef<boolean>;
  describedByRef: ComputedRef<string>;
  surfaceElement: () => HTMLElement | null;
  setContent: (element: unknown) => void;
  showPreview: () => void;
  shouldDismissOutsidePress: (event: PointerEvent) => boolean;
  toggle: () => void;
  scheduleShow: () => void;
  scheduleHide: () => void;
  cancelHide: () => void;
  clearTimeouts: () => void;
}

function isTextField(element: HTMLElement): boolean {
  if (element.localName === 'input') {
    return !NON_TEXT_INPUT_TYPES.has((element.getAttribute('type') ?? 'text').toLowerCase());
  }
  return element.matches('textarea, [contenteditable]:not([contenteditable="false"])');
}

export function useTooltip(options: TooltipOptions = {}): TooltipReturn {
  const {ref, positionRef, interactionRef, anchorId, describedBy, renderTooltip, show, hide} = useTooltipInternal(options);
  return {ref, positionRef, interactionRef, anchorId, describedBy, renderTooltip, show, hide};
}

export function useTooltipInternal(options: UseTooltipInternalOptions = {}): UseTooltipInternalReturn {
  const presentInterest = inject(TooltipPresentInterestContext, null);
  const placement = computed(() => options.placement ?? 'above');
  const alignment = computed(() => options.alignment ?? 'center');
  const focusTrigger = computed(() => options.focusTrigger ?? 'auto');
  const touchTrigger = computed(() => options.touchTrigger ?? 'auto');
  const isEnabled = computed(() => options.isEnabled !== false);
  const generatedId = useLayerId();
  const inheritedDescribes = inject(TooltipDescribesContext, true);
  const describes = computed(() => toValue(options.describes) ?? inheritedDescribes);
  const describedBy = computed(() => describes.value
    ? (toValue(options.id) ?? generatedId + DESCRIPTION_SUFFIX) : '');
  const control = computed(() => toValue(options.open) ?? options.isOpen);
  const internalOpen = ref(control.value ?? (options.isDefaultOpen === true));
  const isOpen = computed(() => control.value ?? internalOpen.value);
  const triggerEl = shallowRef<HTMLElement | null>(null);
  const positionEl = shallowRef<HTMLElement | null>(null);
  const contentEl = shallowRef<HTMLElement | null>(null);
  const held = ref(false);
  let pressDown = false;
  let holdFromPress = false;
  let justHeld = false;
  let holdTask: ReturnType<typeof setTimeout> | undefined;
  let stopPress: (() => void) | undefined;
  let detach: (() => void) | undefined;
  let reopenForFocus: (() => void) | undefined;
  let detachPending = false;
  let wasSuppressed = false;
  let disposed = false;
  const presented = ref(false);
  let showTimer: ReturnType<typeof setTimeout> | undefined;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;

  const surfaceElement = () =>
    (positionEl.value ?? triggerEl.value)?.ownerDocument.getElementById(generatedId) ?? null;

  function clearTimeouts(): void {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    showTimer = hideTimer = undefined;
  }

  function setOpen(next: boolean): void {
    if (control.value !== undefined || internalOpen.value === next) return;
    internalOpen.value = next;
  }

  function showPreview(): void {
    clearTimeouts();
    if (isEnabled.value) setOpen(true);
  }

  function hide(): void {
    clearTimeouts();
    held.value = false;
    holdFromPress = false;
    justHeld = false;
    clearTimeout(holdTask);
    touch.clearTapOpen();
    if (control.value !== undefined) options.onHide?.();
    else setOpen(false);
  }

  const touch = useTouchTriggerInternal(() => ({
    touchTrigger: touchTrigger.value,
    isEnabled: isEnabled.value,
    isControlled: control.value !== undefined,
    isOpen: isOpen.value,
    layerId: generatedId,
    triggerRef: triggerEl,
    show: showPreview,
    hide,
  }), () => {
    if (holdFromPress) {
      holdFromPress = false;
      held.value = false;
    }
  }, true);

  function show(): void {
    clearTimeouts();
    if (!isEnabled.value) return;
    held.value = true;
    holdFromPress = pressDown;
    justHeld = true;
    clearTimeout(holdTask);
    holdTask = setTimeout(() => { justHeld = false; }, 0);
    touch.armOutsideDismiss();
    if (control.value !== undefined) options.onShow?.();
    else setOpen(true);
  }

  function scheduleShow(): void {
    if (!isEnabled.value || control.value === false) return;
    clearTimeouts();
    showTimer = setTimeout(showPreview, options.delay ?? 200);
  }

  function scheduleHide(): void {
    if (control.value === true || held.value) return;
    clearTimeouts();
    const delay = options.hideDelay ?? 0;
    hideTimer = setTimeout(() => setOpen(false), delay > 0 ? delay : HOVER_BRIDGE_DELAY);
  }

  function cancelHide(): void {
    clearTimeout(hideTimer);
    hideTimer = undefined;
  }

  function trackPress(element: HTMLElement, event: PointerEvent): void {
    stopPress?.();
    const view = element.ownerDocument.defaultView;
    if (!view) return;
    pressDown = true;
    const release = (end: PointerEvent) => {
      if (end.pointerId !== event.pointerId) return;
      const releasedOnTrigger = end.type === 'pointerup' && end.target instanceof view.Node &&
        element.contains(end.target);
      stopPress?.();
      if (!holdFromPress) return;
      holdFromPress = false;
      if (!releasedOnTrigger) {
        held.value = false;
        if (end.target instanceof view.Node && surfaceElement()?.contains(end.target)) cancelHide();
        else scheduleHide();
      }
    };
    stopPress = () => {
      view.removeEventListener('pointerup', release, true);
      view.removeEventListener('pointercancel', release, true);
      pressDown = false;
      stopPress = undefined;
    };
    view.addEventListener('pointerup', release, true);
    view.addEventListener('pointercancel', release, true);
  }

  function settleDetach(): void {
    if (!detachPending) return;
    detachPending = false;
    if (!disposed && !isEnabled.value && control.value === undefined) {
      wasSuppressed = true;
      hide();
    }
  }

  function interactionRef(target: MergedRefValue<HTMLElement>): void | (() => void) {
    const element = resolveAnchor(target);
    if (element === triggerEl.value) return;
    detach?.();
    detach = undefined;
    triggerEl.value = element;
    if (!element) return;
    settleDetach();
    const stopModality = trackInteractionModalityIn(element.ownerDocument);
    let countedFocus = false;
    const countsFocus = (target: EventTarget | null) => isFocusOnTrigger(target, element, focusTrigger.value);
    const enter = () => { if (!touch.isTouchInteraction()) scheduleShow(); };
    const leave = (event: MouseEvent) => {
      const next = event.relatedTarget;
      if (!touch.isTouchInteraction() && (!isNode(next) || !surfaceElement()?.contains(next))) {
        scheduleHide();
      }
    };
    const press = (event: PointerEvent) => {
      trackPress(element, event);
      if (held.value) {
        if (justHeld) holdFromPress = true;
        return;
      }
      if (touch.handlePointerDown(event)) {
        clearTimeouts();
        return;
      }
      if (control.value === undefined) hide();
    };
    const openForFocus = (target: EventTarget | null) => {
      countedFocus = countsFocus(target);
      if (!countedFocus || !isEnabled.value || touch.isTouchInteraction() ||
        !isHTMLElement(target)) return;
      if (!isTextField(target) && getInteractionModality(target) === 'pointer') return;
      if (!target.matches(':focus-visible')) return;
      if (control.value === false) {
        clearTimeouts();
        options.onShow?.();
      } else {
        showPreview();
      }
    };
    const focusIn = (event: FocusEvent) => openForFocus(event.target);
    reopenForFocus = () => {
      if (!wasSuppressed || !isEnabled.value) return;
      wasSuppressed = false;
      const target = element.ownerDocument.activeElement;
      if (control.value === undefined && target && element.contains(target)) openForFocus(target);
    };
    const focusOut = (event: FocusEvent) => {
      const next = event.relatedTarget;
      if (isNode(next) && (element.contains(next) || surfaceElement()?.contains(next))) return;
      if (held.value && isOpen.value && isNode(next)) {
        noteOutsideDismissal(element.ownerDocument);
        hide();
      } else if (countedFocus || countsFocus(event.target)) {
        scheduleHide();
      }
      countedFocus = false;
    };
    element.addEventListener('pointerenter', touch.handlePointerEnter);
    element.addEventListener('pointerdown', press);
    element.addEventListener('mouseenter', enter);
    element.addEventListener('mouseleave', leave);
    element.addEventListener('focusin', focusIn);
    element.addEventListener('focusout', focusOut);
    reopenForFocus();
    const state = presentInterest?.current;
    if (state && !state.isRead) {
      state.isRead = true;
      if (isEnabled.value && control.value === undefined) {
        if (state.interest === 'hover') enter();
        if (state.interest === 'tap') {
          touch.isTouchPointerRef.value = true;
          touch.answerTap(state.tapEvent);
        }
        const focused = element.ownerDocument.activeElement;
        if (state.interest === 'focus' && focused && element.contains(focused)) {
          openForFocus(focused);
        }
      }
    }
    detach = () => {
      reopenForFocus = undefined;
      stopPress?.();
      stopModality();
      element.removeEventListener('pointerenter', touch.handlePointerEnter);
      element.removeEventListener('pointerdown', press);
      element.removeEventListener('mouseenter', enter);
      element.removeEventListener('mouseleave', leave);
      element.removeEventListener('focusin', focusIn);
      element.removeEventListener('focusout', focusOut);
      detachPending = true;
      queueMicrotask(settleDetach);
    };
    return () => {
      if (triggerEl.value === element) interactionRef(null);
    };
  }

  function positionRef(value: MergedRefValue<HTMLElement>): void | (() => void) {
    const element = resolveAnchor(value);
    positionEl.value = element;
    if (element) return () => {
      if (positionEl.value === element) positionEl.value = null;
    };
  }

  function setContent(element: unknown): void {
    contentEl.value = element as HTMLElement | null;
  }

  useAnnounceRenderedText(
    contentEl,
    () => held.value && isOpen.value && presented.value,
    'pinned',
    {observeChanges: true},
  );

  watch(isOpen, open => {
    if (!open && presented.value) {
      presented.value = false;
      options.onHide?.();
    }
  }, {flush: 'post'});

  watch(control, value => {
    if (value === undefined) return;
    internalOpen.value = value;
    clearTimeouts();
    if (value === false) {
      held.value = false;
      holdFromPress = false;
      touch.clearTapOpen();
    }
  }, {flush: 'sync'});
  watch(isEnabled, enabled => {
    if (!enabled) {
      clearTimeout(showTimer);
      showTimer = undefined;
    } else {
      reopenForFocus?.();
    }
  }, {flush: 'sync'});
  onScopeDispose(() => {
    disposed = true;
    detach?.();
    clearTimeouts();
    clearTimeout(holdTask);
    stopPress?.();
  });

  function onSurfaceFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (held.value && isOpen.value && isNode(next) &&
        !triggerEl.value?.contains(next) && !surfaceElement()?.contains(next)) {
      const doc = contentEl.value?.ownerDocument ?? next.ownerDocument;
      if (doc) noteOutsideDismissal(doc);
      hide();
    }
  }

  const shouldDismissOutsidePress = (event: PointerEvent) => {
    const trigger = triggerEl.value;
    const view = trigger?.ownerDocument.defaultView;
    return !(view && event.target instanceof view.Node && trigger?.contains(event.target)) &&
      (!touch.isTapOpen() || (event.pointerType !== 'touch' && event.pointerType !== 'pen'));
  };
  const toggle = () => { if (isOpen.value) hide(); else show(); };

  const renderTooltip: TooltipReturn['renderTooltip'] = (content, props) => h(Layer, {
    id: generatedId,
    open: isOpen.value,
    anchor: positionEl.value,
    positioning: 'anchor',
    onPresented: () => {
      if (!isOpen.value || presented.value) return;
      presented.value = true;
      options.onShow?.();
    },
    placement: props?.placement ?? placement.value,
    alignment: props?.alignment ?? alignment.value,
    offset: 'var(--spacing-1)',
    role: 'tooltip',
    className: 'astryx-tooltip',
    returnFocus: false,
    keepsAnchorClear: true,
    scrollsOnOverflow: true,
    keepsMountAfterShow: true,
    dismissOnOutsidePress: true,
    shouldDismissOutsidePress,
    'onUpdate:open': (open: boolean) => { if (!open) hide(); },
    onMouseenter: cancelHide,
    onMouseleave: scheduleHide,
    onFocusout: onSurfaceFocusOut,
  }, {
    default: () => h('div', {
      class: 'astryx-tooltip__content', ref: setContent,
      id: describedBy.value || undefined,
      'aria-hidden': describes.value || held.value ? undefined : true,
    }, [content]),
    whileUnmounted: () => describes.value
      ? h(TooltipDescription, {id: describedBy.value, content}) : null,
  });

  return {
    get isOpen() { return isOpen.value; },
    get describedBy() { return describedBy.value; },
    get anchorId() { return `--astryx-layer-${generatedId.replace(/:/g, '')}`; },
    ref: element => {
      const releasePosition = positionRef(element);
      const releaseInteraction = interactionRef(element);
      if (releasePosition || releaseInteraction) return () => {
        releaseInteraction?.();
        releasePosition?.();
      };
    },
    positionRef, interactionRef, renderTooltip,
    show, hide, toggle, scheduleShow, scheduleHide, cancelHide, clearTimeouts,
    isOpenRef: isOpen,
    placementRef: placement,
    alignmentRef: alignment,
    focusTriggerRef: focusTrigger,
    touchTriggerRef: touchTrigger,
    isEnabledRef: isEnabled,
    describedByRef: describedBy,
    surfaceElement, setContent, showPreview, shouldDismissOutsidePress,
  };
}
