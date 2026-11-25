// Copyright (c) Meta Platforms, Inc. and affiliates.

import {containsAlongFlatTree, deepActiveElementFor} from '../../composables/flatTree';
import {collapseRadioGroups, getFocusableElements} from '../../composables/useFocusTrap';

function tabbablesIn(region: HTMLElement | null): HTMLElement[] {
  if (!region) return [];
  const view = region.ownerDocument.defaultView;
  return getFocusableElements(region).filter(element => {
    if (element.tabIndex < 0) return false;
    for (let node = element.parentElement; node && node !== region.parentElement; node = node.parentElement) {
      if (view?.getComputedStyle(node).display === 'none') return false;
    }
    return true;
  });
}

/** Tab cycles through the header, the menu as one stop, and the footer. */
export function moveRegionsTab(
  event: KeyboardEvent,
  menu: HTMLElement | null,
  header: HTMLElement | null,
  footer: HTMLElement | null,
  isFromFlyout = false,
): void {
  if (!menu) return;
  event.preventDefault();
  event.stopPropagation();

  const active = deepActiveElementFor(menu);
  const stops = collapseRadioGroups([...tabbablesIn(header), menu, ...tabbablesIn(footer)], active);
  if (stops.length === 1) {
    if (isFromFlyout) menu.focus();
    return;
  }

  const menuIndex = stops.indexOf(menu);
  const activeIndex = containsAlongFlatTree(menu, active)
    ? menuIndex
    : stops.findIndex(stop => containsAlongFlatTree(stop, active));
  const index = activeIndex < 0 ? menuIndex : activeIndex;
  const step = event.shiftKey ? -1 : 1;
  const next = stops[(index + step + stops.length) % stops.length]!;
  next.focus();
  if (!containsAlongFlatTree(next, deepActiveElementFor(next))) menu.focus();
}
