// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layout/*.stylex.ts 的类名辅助

/**
 * @file layoutStyles.ts
 * @output 官方 StyleX style key → 内部类名（`.astryx-layout__<kebab-key>`）
 * @position Layout 家族共享实现细节；与 `layout.css` / `Layout.vue` 中的规则一一对应。
 *
 * 官方 `stylex.props(styles.a, styles.b)` 编译成「多个哈希原子类」；Vue 版没有
 * StyleX 编译器，因此把**每个官方 style key** 翻译成一个可读内部类（声明逐条照抄）。
 * 组件的类组合逻辑与官方 `stylex.props(...)` 的参数顺序一一对应，保证同一属性上的
 * 「后者覆盖前者」与官方一致（样式表内的规则顺序 = 官方 style key 抽取顺序）。
 */

/** 官方 style key → 内部类名后缀（`.` → `-`、驼峰 → kebab、`_` → `-`）。 */
export function sanitizeStyleKey(key: string): string {
  return key
    .replace(/\./g, '-')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/_/g, '-')
    .toLowerCase();
}

/**
 * `layoutStyleKey('paddingStyles.2')` → `'astryx-layout__padding-styles-2'`
 *
 * 规则名与 `Layout.vue` / 各子组件 `<style>` 中的选择器逐字符一致。
 */
export function layoutStyleKey(key: string): string {
  return `astryx-layout__${sanitizeStyleKey(key)}`;
}

/** 过滤空值并把类名拼成字符串（等价于 `stylex.props` 的 class 合并）。 */
export function classes(...parts: ReadonlyArray<string | false | null | undefined>): string {
  return parts.filter((part): part is string => typeof part === 'string' && part !== '').join(' ');
}

/** spacing step → 官方 style key 的公共后缀：`0.5` → `0.5`（`paddingStyles.0.5`）。 */
export function spacingKey(step: number): string {
  return String(step);
}
