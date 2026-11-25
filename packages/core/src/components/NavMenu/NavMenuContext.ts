// Copyright (c) Meta Platforms, Inc. and affiliates.

import {inject, type InjectionKey} from 'vue';
import {createLayerScopedContext} from '../Layer/layerScopedContext';

export type NavHeadingMenuSize = 'sm' | 'md' | 'lg';

export interface NavHeadingCloseContextValue {
  closeMenu: () => void;
}

export interface NavHeadingMenuContextValue extends NavHeadingCloseContextValue {
  size: NavHeadingMenuSize;
}

export const NavHeadingCloseContext: InjectionKey<NavHeadingCloseContextValue | null> =
  Symbol.for('astryx.context.NavHeadingCloseContext.v1');
export const NavHeadingDismissContext: InjectionKey<{dismiss: () => void} | null> =
  Symbol.for('astryx.context.NavHeadingDismissContext.v1');
export const NavHeadingMenuHostContext: InjectionKey<boolean> =
  Symbol.for('astryx.context.NavHeadingMenuHostContext.v1');

export const NavHeadingMenuContext = createLayerScopedContext<NavHeadingMenuContextValue | null>(
  'NavHeadingMenuContext',
  1,
  null,
);

export function useNavHeadingCloseContext(): NavHeadingCloseContextValue | null {
  return inject(NavHeadingCloseContext, null);
}

export function useNavHeadingMenuContext(): NavHeadingMenuContextValue | null {
  return inject(NavHeadingMenuContext, null);
}
