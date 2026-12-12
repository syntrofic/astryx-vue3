// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Core 0.7.23 Layer/layerClickBoundary.ts.
import {layerRootProps} from './layerHost';

// Vue's native event keys use onPointerdown, onMousedown, onDblclick, etc.
// Also accept the corresponding upstream spelling in a caller's props.
const boundaryEvents = [
  'onClick', 'onAuxClick', 'onDoubleClick', 'onContextMenu',
  'onMouseDown', 'onMouseUp', 'onMouseMove', 'onMouseOver', 'onMouseOut',
  'onPointerDown', 'onPointerUp', 'onPointerMove', 'onPointerOver', 'onPointerOut',
  'onPointerCancel', 'onGotPointerCapture', 'onLostPointerCapture',
  'onTouchStart', 'onTouchMove', 'onTouchEnd', 'onTouchCancel',
] as const;
type BoundaryEvent = typeof boundaryEvents[number];
type VueEvent = 'onClick' | 'onAuxclick' | 'onDblclick' | 'onContextmenu'
  | 'onMousedown' | 'onMouseup' | 'onMousemove' | 'onMouseover' | 'onMouseout'
  | 'onPointerdown' | 'onPointerup' | 'onPointermove' | 'onPointerover' | 'onPointerout'
  | 'onPointercancel' | 'onGotpointercapture' | 'onLostpointercapture'
  | 'onTouchstart' | 'onTouchmove' | 'onTouchend' | 'onTouchcancel';
type Handler = (event: Event) => void;
export type LayerClickBoundaryProps = Record<BoundaryEvent | VueEvent, Handler> &
  Readonly<Record<`data-${string}`, string>>;

const stopped = () => true;

/**
 * Teleported Vue content already sits outside the logical parent's DOM.
 * Preserve native propagation for document-level dismissal listeners. For
 * synthetic event adapters, mark their own bubbling phase as stopped.
 */
export function layerClickBoundary(
  own: Readonly<Record<string, unknown>> = {},
): LayerClickBoundaryProps {
  const props: Partial<LayerClickBoundaryProps> = {...layerRootProps};
  for (const name of boundaryEvents) {
    const key = (name === 'onDoubleClick' ? 'onDblclick'
      : name.slice(0, 3) + name.slice(3).toLowerCase()) as VueEvent;
    const handler = own[key] ?? own[name];
    const dispatch: Handler = event => {
      if (typeof handler === 'function') handler(event);
      else if (Array.isArray(handler)) {
        for (const listener of handler) if (typeof listener === 'function') listener(event);
      }
      if (Object.isExtensible(event)) {
        (event as Event & {isPropagationStopped?: () => boolean}).isPropagationStopped = stopped;
      }
    };
    props[key] = dispatch;
    // Only the spelling used by Vue should become a DOM listener on spread.
    if (name !== key) Object.defineProperty(props, name, {value: dispatch});
  }
  return props as LayerClickBoundaryProps;
}
