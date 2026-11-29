/**
 * @file useSiteMode.ts
 * @output Reactive light/dark mode of the website chrome.
 * @position Templates gallery + preview dialog theme-mode input.
 *
 * The upstream docsite reads its theme mode from a React context
 * (`useThemeMode`). Here the site mode is owned by WebsiteApp and applied by
 * the root `<Theme>`; `useTheme().mode` resolves the same context to a
 * reactive 'light' | 'dark', which is exactly what the template previews
 * render with.
 */
import {computed, type ComputedRef} from 'vue';
import {useTheme} from '@syntrofic/core/theme';

export type SiteMode = 'light' | 'dark';

/** Reactive site mode (resolved — never 'system'). */
export function useSiteMode(): ComputedRef<SiteMode> {
  const siteTheme = useTheme();
  return computed(() => siteTheme.mode);
}
