// Copyright (c) Meta Platforms, Inc. and affiliates.

import {
  computed,
  h,
  isRef,
  nextTick,
  onUpdated,
  shallowRef,
  toValue,
  watch,
  watchEffect,
  type CSSProperties,
  type MaybeRefOrGetter,
  type Ref,
  type VNode,
  type VNodeChild,
} from 'vue';
import {resolveAnchor, useLayerId} from '../Layer';
import {resolvePositionAnchor} from '../Layer/resolveAnchor';
import {isHTMLElement, useDevWarning, warnOnce} from '../../composables';
import {containsAlongFlatTree, deepActiveElement, deepActiveElementFor} from '../../composables/flatTree';
import {mergeRefs, type MergedRefValue, type VueRef} from '../../composables/useMergedRefs';
import {getFocusableElements} from '../../composables/focusableSelector';
import type {LayerContextRenderProps} from '../Layer/Layer.types';
import type {XStyle} from '../../utils';
import PopoverSurface from './PopoverSurface.vue';
import type {SpacingStep} from './Popover.types';

type AnchorRef = Readonly<Ref<Element | null>> | {current: Element | null};

export interface UsePopoverOptions {
  anchorRef?: AnchorRef;
  onShow?: () => void;
  onHide?: () => void;
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties;
  hasLightDismiss?: boolean;
  hasEscapeDismiss?: boolean;
  hasAutoFocus?: boolean;
  hasCloseButton?: boolean;
  closeButtonLabel?: string;
  dialogLabel?: string;
  role?: 'dialog' | 'none';
  isModal?: boolean;
  tabBehavior?: 'contain' | 'pageOrder';
  hasSurface?: boolean;
  padding?: SpacingStep;
  surfaceTarget?: string;
}

export interface InternalPopoverOptions extends UsePopoverOptions {
  onCloseStart?: () => void;
  getRestoreFallback?: () => HTMLElement | null;
  restoreFocusTo?: (element: HTMLElement) => void;
  getOpener?: () => HTMLElement | null;
  onOpenPendingChange?: (isPending: boolean) => void;
  writesEntranceSide?: boolean;
  onPlacedAfresh?: () => void;
  surfaceProps?: Record<string, unknown>;
  surfaceRef?: VueRef<HTMLDivElement>;
  getInvoker?: (own: HTMLElement | null) => HTMLElement | null;
  /** The owning menu handles outside touch pans itself. */
  ownsOutsidePan?: boolean;
}

export interface UsePopoverReturn {
  triggerRef: (element: MergedRefValue<HTMLElement>) => void;
  contentRef: Readonly<Ref<HTMLDivElement | null>>;
  anchorId: string;
  show: (options?: {skipAutoFocus?: boolean}) => void;
  hide: () => void;
  toggle: () => void;
  isOpen: boolean;
  id: string;
  render: (children: VNodeChild | (() => VNodeChild), props?: LayerContextRenderProps) => VNode;
  triggerProps: {
    'aria-haspopup': 'dialog' | 'true';
    'aria-expanded': boolean;
    'aria-controls': string;
  };
}

export interface UsePopoverInternalReturn extends UsePopoverReturn {
  isFocusInScope: (surface: Element | null) => boolean;
}

const heldAnchors = new WeakMap<HTMLElement, number>();

function holdAnchorAtRest(anchor: Element) {
  const control = anchor.closest<HTMLElement>('[data-astryx-pressable]');
  if (!control) return;
  const count = heldAnchors.get(control) ?? 0;
  heldAnchors.set(control, count + 1);
  if (count === 0) control.style.setProperty('--_astryx-press-scale', '1');
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    const left = (heldAnchors.get(control) ?? 1) - 1;
    if (left > 0) heldAnchors.set(control, left);
    else {
      heldAnchors.delete(control);
      control.style.removeProperty('--_astryx-press-scale');
    }
  };
}

export function usePopover<TabBehavior extends UsePopoverOptions['tabBehavior'] = UsePopoverOptions['tabBehavior']>(
  input: MaybeRefOrGetter<UsePopoverOptions & {
    tabBehavior?: TabBehavior;
    isModal?: [TabBehavior] extends ['pageOrder'] ? false : boolean;
  }> = {},
): UsePopoverReturn {
  return usePopoverInternal(input);
}

export function usePopoverInternal(input: MaybeRefOrGetter<InternalPopoverOptions> = {}): UsePopoverInternalReturn {
  const layerId = useLayerId();
  const anchorId = `--astryx-layer-${layerId.replace(/:/g, '')}`;
  const options = computed(() => toValue(input));
  const trigger = shallowRef<HTMLElement | null>(null);
  const contentRef = shallowRef<HTMLDivElement | null>(null);
  const externalAnchor = shallowRef<HTMLElement | SVGSVGElement | null>(null);
  const requested = shallowRef(false);
  const presented = shallowRef(false);
  const shouldFocus = shallowRef(true);
  const passesTab = shallowRef(false);
  let opener: HTMLElement | null = null;

  watch([() => options.value.surfaceRef, contentRef], ([ref, node], _, cleanup) => {
    if (!ref || !node) return;
    const release = mergeRefs(ref)(node);
    if (release) cleanup(release);
  }, {flush: 'sync'});

  function isFocusInScope(surface: Element | null): boolean {
    const doc = surface?.ownerDocument ?? anchor.value?.ownerDocument ?? trigger.value?.ownerDocument;
    const active = deepActiveElement(doc ?? (typeof document === 'undefined' ? null : document));
    return !!active && [surface, anchor.value, trigger.value].some(el => containsAlongFlatTree(el, active));
  }

  function getInvoker(): HTMLElement | null {
    const button = trigger.value;
    const own = button ? (button.tabIndex >= 0 ? button :
      getFocusableElements(button).find(element => element.tabIndex >= 0) ?? button)
      : isHTMLElement(anchor.value) && anchor.value.tabIndex >= 0 ? anchor.value : null;
    return options.value.getInvoker ? options.value.getInvoker(own) : own;
  }

  function syncAnchor(): void {
    const ref = options.value.anchorRef;
    const element = ref ? (isRef(ref) ? ref.value : ref.current) : null;
    if (!element?.isConnected) {
      externalAnchor.value = null;
      return;
    }
    const anchor = resolvePositionAnchor(element);
    if (!anchor && element.namespaceURI === 'http://www.w3.org/2000/svg') {
      warnOnce('usePopover:anchor-svg-shape', 'usePopover',
        'Anchor to the outermost <svg> or to an HTML element; SVG shapes and nested SVG elements have no CSS layout box.');
    }
    externalAnchor.value = anchor;
  }

  const anchor = computed(() => options.value.anchorRef ? externalAnchor.value : trigger.value);
  const isOpen = computed(() => requested.value && presented.value);
  watch([requested, anchor], ([open, element], _, cleanup) => {
    if (open && element) {
      const release = holdAnchorAtRest(element);
      if (release) cleanup(release);
    }
  }, {flush: 'sync', immediate: true});
  useDevWarning('usePopover',
    'role="dialog" without a dialogLabel renders an unnamed dialog. Supply dialogLabel or use role="none" for menus and listboxes.',
    () => options.value.role !== 'none' && !options.value.dialogLabel,
  );
  watchEffect(syncAnchor);
  onUpdated(syncAnchor);

  function show({skipAutoFocus = false}: {skipAutoFocus?: boolean} = {}): void {
    syncAnchor();
    if (!requested.value) passesTab.value = options.value.tabBehavior === 'pageOrder';
    const context = trigger.value ?? anchor.value;
    const active = context ? deepActiveElementFor(context) :
      deepActiveElement(typeof document === 'undefined' ? null : document);
    if (!containsAlongFlatTree(contentRef.value, active)) {
      opener = options.value.getOpener?.() ?? (isHTMLElement(active) ? active : null);
    }
    shouldFocus.value = !skipAutoFocus;
    requested.value = true;
  }

  function hide(): void {
    requested.value = false;
  }

  function render(children: VNodeChild | (() => VNodeChild), layer: LayerContextRenderProps = {}): VNode {
    const current = options.value;
    const pageOrder = requested.value ? passesTab.value : current.tabBehavior === 'pageOrder';
    return h(PopoverSurface, {
      surfaceProps: current.surfaceProps,
      onSurfaceChange: (surface: HTMLDivElement | null) => { contentRef.value = surface; },
      open: requested.value,
      anchor: anchor.value,
      getTrigger: () => opener?.isConnected ? opener : trigger.value,
      getInvoker,
      getRestoreTarget: () => opener,
      getRestoreFallback: current.getRestoreFallback,
      restoreFocusTo: current.restoreFocusTo,
      onOpenPendingChange: current.onOpenPendingChange,
      onPlacedAfresh: current.onPlacedAfresh,
      writesEntranceSide: current.writesEntranceSide,
      passesTab: pageOrder,
      isEscapeInScope: pageOrder ? isFocusInScope : undefined,
      waitsForAnchor: current.anchorRef != null,
      onPresented: () => {
        if (!requested.value || presented.value) return;
        presented.value = true;
        options.value.onShow?.();
      },
      onConcealed: () => {
        if (!presented.value) return;
        presented.value = false;
        options.value.onCloseStart?.();
        // Let the inner Layer finish returning focus before callers redirect it.
        void nextTick(() => options.value.onHide?.());
      },
      layerId,
      layerAs: layer.as,
      layerRole: layer.role,
      layerAriaLabel: layer['aria-label'] ?? layer.ariaLabel,
      layerClass: layer.className,
      layerStyle: layer.style,
      layerXstyle: layer.xstyle,
      positioning: layer.positioning,
      offset: layer.offset ?? 0,
      onLayerMouseEnter: layer.onMouseEnter,
      onLayerMouseLeave: layer.onMouseLeave,
      placement: layer.placement ?? 'above',
      alignment: layer.alignment ?? 'center',
      role: current.role ?? 'dialog',
      label: current.dialogLabel,
      isModal: !pageOrder && (current.isModal ?? true),
      padding: current.padding,
      xstyle: current.xstyle,
      className: current.className,
      style: current.style,
      hasSurface: current.hasSurface ?? true,
      surfaceTarget: current.surfaceTarget,
      matchesTrigger: false,
      hasCloseButton: current.hasCloseButton ?? true,
      closeButtonLabel: current.closeButtonLabel,
      hasLightDismiss: current.hasLightDismiss ?? true,
      ownsOutsidePan: current.ownsOutsidePan,
      hasEscapeDismiss: current.hasEscapeDismiss ?? true,
      hasAutoFocus: (current.hasAutoFocus ?? true) && shouldFocus.value,
      'onUpdate:open': (open: boolean) => { if (!open) hide(); },
    }, {
      default: () => typeof children === 'function' ? children() : children,
    });
  }

  return {
    isFocusInScope,
    triggerRef: element => { trigger.value = resolveAnchor(element); },
    contentRef,
    anchorId,
    show,
    hide,
    toggle: () => { if (requested.value) hide(); else show(); },
    get isOpen() { return isOpen.value; },
    id: layerId,
    render,
    get triggerProps() {
      return {
        'aria-haspopup': options.value.role === 'none' ? ('true' as const) : ('dialog' as const),
        'aria-expanded': isOpen.value,
        'aria-controls': layerId,
      };
    },
  };
}
