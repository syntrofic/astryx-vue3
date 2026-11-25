// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, type MaybeRefOrGetter, toValue} from 'vue';
import {isModifiedClick} from '../DropdownMenu/menuItemRoles';
import {useSideNavRenderMode} from '../SideNav/sideNavContexts';
import {useTopNavRenderMode} from '../TopNav/topNavContexts';
import {useAppShellMobile} from './AppShellMobileContext';

export function useIsInAppShellMobileDrawer() {
  const topNav = useTopNavRenderMode();
  const sideNav = useSideNavRenderMode();
  return computed(() =>
    topNav.value === 'drawer' || sideNav.value === 'drawer' || sideNav.value === 'drawer-content',
  );
}

export function useCloseMobileDrawerOnActivate(isInMobileDrawer: MaybeRefOrGetter<boolean>) {
  const {closeMobileNav} = useAppShellMobile();
  return (event?: MouseEvent): void => {
    if (!toValue(isInMobileDrawer)) return;

    const target = event?.currentTarget as Element | null | undefined;
    const opensElsewhere = event != null && target?.hasAttribute?.('href') &&
      isModifiedClick(event) && !event.defaultPrevented;
    if (!opensElsewhere) closeMobileNav();
  };
}
