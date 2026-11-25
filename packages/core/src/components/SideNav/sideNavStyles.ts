// Copyright (c) Meta Platforms, Inc. and affiliates.
// SideNav 家族共享的类名辅助（官方 stylex.create style key → 内部类名）

/**
 * @file sideNavStyles.ts
 * @output `sideNavStyleKey`：官方 style key → `.astryx-side-nav__<kebab-key>`
 * @position SideNav 家族内部实现细节，与 `SideNav.vue` 的 `<style>` 规则一一对应。
 */

/** 官方 style key → kebab 后缀（`.` → `-`、驼峰 → kebab、`_` → `-`）。 */
export function sanitizeSideNavKey(key: string): string {
  return key
    .replace(/\./g, '-')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/_/g, '-')
    .toLowerCase();
}

/** `sideNavStyleKey('SideNav.styles.root')` → `'astryx-side-nav__side-nav-styles-root'`。 */
export function sideNavStyleKey(key: string): string {
  return `astryx-side-nav__${sanitizeSideNavKey(key)}`;
}
