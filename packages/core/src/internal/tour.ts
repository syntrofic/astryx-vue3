// Copyright (c) Meta Platforms, Inc. and affiliates.
// Internal surface shared with Lab's Tour.
export {usePopoverInternal} from '../components/Popover/usePopover';
export {layerClickBoundary} from '../components/Layer/layerClickBoundary';
import {getActiveModalOutlet as activeOutlet} from '../components/Layer/modalOutlet';
export {getFocusableElements, readsPopoverSource} from '../composables/focusableSelector';
export {focusRegionAround, precedes} from '../composables/useFocusTrap';
export {useIsomorphicLayoutEffect} from '../composables/useIsomorphicLayoutEffect';
export {matchesMediaQuery} from '../composables/mediaQuery';
import {containsAlongFlatTree as contains} from '../composables/flatTree';
export {deepActiveElement} from '../composables/flatTree';
export {takesFocusAsIs} from '../utils/focusReturn';
export {isHTMLElement, isModalDialog, isShownAsPopover} from '../composables/nodeType';

export function getActiveModalOutlet(): HTMLDialogElement | null {
  return activeOutlet();
}

export function containsAlongFlatTree(ancestor: Node, node: Node): boolean {
  return contains(ancestor, node);
}
