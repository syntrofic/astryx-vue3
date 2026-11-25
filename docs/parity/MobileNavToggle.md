# MobileNavToggle 一致性报告

- 官方来源：`packages/core/src/MobileNav/MobileNavToggle.tsx`（121 行）+ 同名 `doc.mjs`
- Vue 实现：`packages/core/src/components/MobileNav/MobileNavToggle.vue`
- 结论：DOM ✅ / 样式 n/a（复用 Button）/ 行为 ✅
- 覆盖：fixtures 2 条（default / label）。无 `AppShellMobileContext` 时官方渲染 null
  （断点以上 / 未启用），Vue 版同样无按钮输出（SSR 注释节点被 L2 归一化忽略）。
- 已对齐：可见条件（`isMobile && isMobileNavEnabled`）、`Button variant=ghost isIconOnly`、
  `label` 缺省 `@astryx.mobileNav.toggle.open`（英文 "Open navigation"，经
  `useComponentTranslator`）、默认图标 `menu`、`aria-expanded`（AppShell 上下文状态）、
  `aria-controls`（`mobileNavId`）、`data-testid` 缺省 `mobile-nav-toggle`、
  调用方 `onClick` 在 toggle 之后执行（官方 composeEventHandlers 顺序）。

## 已登记偏差

无（组件极薄；按压/图标均复用已验收的 Button/Icon）。

## 未覆盖/后续

- AppShell 内的自动放置（`hasAutoToggle`）由 AppShell 接线后覆盖；
- 与 `MobileNav` 的 `aria-controls` 联动依赖 AppShell 提供 `mobileNavId`（已支持）。
