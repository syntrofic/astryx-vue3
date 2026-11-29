/**
 * @file useIsMobile.ts
 * @output Reactive boolean: viewport below the AppShell `md` mobile breakpoint.
 * @position Templates gallery + preview dialog layout switch.
 *
 * The upstream docsite reads `useAppShellMobile()` (AppShell's default `md`
 * breakpoint, exclusive upper edge: `(width < 768px)`). The website shell is
 * not an AppShell, so the same media query is used directly.
 */
import {useMediaQuery} from '@syntrofic/core/composables';

export function useIsMobile() {
  return useMediaQuery('(width < 768px)', false);
}
