// Copyright (c) Meta Platforms, Inc. and affiliates.

import {
  computed,
  h,
  isRef,
  nextTick,
  onUpdated,
  shallowRef,
  toValue,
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
import type {MergedRefValue} from '../../composables/useMergedRefs';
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
  hasSurface?: boolean;
  padding?: SpacingStep;
  surfaceTarget?: string;
}

interface InternalUsePopoverOptions extends UsePopoverOptions {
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

export function usePopover(input: MaybeRefOrGetter<UsePopoverOptions> = {}): UsePopoverReturn {
  return usePopoverInternal(input);
}

export function usePopoverInternal(input: MaybeRefOrGetter<InternalUsePopoverOptions> = {}): UsePopoverReturn {
  const layerId = useLayerId();
  const surfaceId = useLayerId();
  const anchorId = `--astryx-layer-${layerId.replace(/:/g, '')}`;
  const options = computed(() => toValue(input));
  const trigger = shallowRef<HTMLElement | null>(null);
  const contentRef = shallowRef<HTMLDivElement | null>(null);
  const externalAnchor = shallowRef<HTMLElement | SVGSVGElement | null>(null);
  const requested = shallowRef(false);
  const presented = shallowRef(false);
  const shouldFocus = shallowRef(true);
  let opener: HTMLElement | null = null;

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
  useDevWarning('usePopover',
    'role="dialog" without a dialogLabel renders an unnamed dialog. Supply dialogLabel or use role="none" for menus and listboxes.',
    () => options.value.role !== 'none' && !options.value.dialogLabel,
  );
  watchEffect(syncAnchor);
  onUpdated(syncAnchor);

  function show({skipAutoFocus = false}: {skipAutoFocus?: boolean} = {}): void {
    syncAnchor();
    const context = trigger.value ?? anchor.value;
    const active = context ? deepActiveElementFor(context) :
      deepActiveElement(typeof document === 'undefined' ? null : document);
    if (!containsAlongFlatTree(contentRef.value, active)) {
      opener = isHTMLElement(active) ? active : null;
    }
    shouldFocus.value = !skipAutoFocus;
    requested.value = true;
  }

  function hide(): void {
    requested.value = false;
  }

  function render(children: VNodeChild | (() => VNodeChild), layer: LayerContextRenderProps = {}): VNode {
    const current = options.value;
    return h(PopoverSurface, {
      onSurfaceChange: (surface: HTMLDivElement | null) => { contentRef.value = surface; },
      open: requested.value,
      anchor: anchor.value,
      getTrigger: () => opener?.isConnected ? opener : trigger.value,
      waitsForAnchor: current.anchorRef != null,
      onPresented: () => {
        if (!requested.value || presented.value) return;
        presented.value = true;
        options.value.onShow?.();
      },
      onConcealed: () => {
        if (!presented.value) return;
        presented.value = false;
        // Let the inner Layer finish returning focus before callers redirect it.
        void nextTick(() => options.value.onHide?.());
      },
      id: surfaceId,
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
      isModal: current.isModal ?? true,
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
