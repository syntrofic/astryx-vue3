# Side Nav Heading

> 状态：**todo** · Tier 5 · 应用骨架与数据 · 官方分类：Navigation / Navigation · 官方源码 `SideNav`（3969 行）

Product/suite/account heading with smart interaction boundary logic for links and a menu popover.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `heading` | `string` | ✅ | `` | Product/app name. |
| `icon` | `ReactNode` |  | `` | Product/app icon. |
| `headingHref` | `string` |  | `` | Link for the heading. |
| `superheading` | `string` |  | `` | Text above the heading. |
| `superheadingHref` | `string` |  | `` | Link for the superheading. |
| `subheading` | `string` |  | `` | Text below the heading. |
| `subheadingHref` | `string` |  | `` | Link for the subheading. |
| `menu` | `ReactNode` |  | `` | Menu content rendered inside a popover. |
| `headerEndContent` | `ReactNode` |  | `` | Content rendered at the trailing edge of the heading row, between text and chevron. Useful for badges, status indicators, or compact action buttons. Hidden when collapsed. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# SideNavHeading 一致性报告

- 官方来源：`packages/core/src/SideNav/SideNavHeading.tsx`（1014 行）+ `SideNavHeading.doc.mjs`
- Vue 实现：`packages/core/src/components/SideNav/SideNavHeading.vue`（SideNav 目录内，
  遵循其 README/index 风格）+ `sideNavHeadingPopover.ts`
- 结论：DOM ✅ / 样式 ✅（SideNavHeading 的全部 style key 均 ✅）/ 行为 ✅（最小实现，见偏差）
- 覆盖：fixtures 5 条（default / super-sub / heading-href / independent-links /
  heading-href-end-content）；单测 10 例（SSR 六条交互边界分支、menu trigger 打开面板、
  折叠模式 icon-only + Tooltip、折叠无 icon 不渲染）。
- 已对齐：展开态分支（整标题链接 / 整标题链接 + endContent 外置 / 整标题 trigger /
  独立链接 + chevron trigger / 静态独立链接 / 静态无链接）、`themeProps('side-nav-heading')`、
  `headingCompact`（仅静态独立链接与折叠 popover）、chevron 的 28px 盒 + `font-size:inherit`、
  `aria-label="‹heading›, Open menu"`、`aria-haspopup`/`aria-expanded`/`aria-controls`
  （`_R_0_` 与 React useId 同形）、折叠态 `SideNavCollapseContext.isCollapsed` 驱动的
  icon-only 链接 / 菜单按钮 / 纯图标 div、`Tooltip placement="end"` 锚定折叠元素、
  折叠无 icon 返回 null。

## 已登记偏差

| 位置 | 偏差 | 原因 | 影响 |
| --- | --- | --- | --- |
| 菜单浮层锚点解析 | **✅ 已改 `Layer/resolveAnchor`**：`sideNavHeadingPopover.setAnchorEl` 与组件侧 `asHtmElement` 不再用 `instanceof HTMLElement` 丢弃组件实例（自定义 link 组件场景走 `$el` / `defineExpose({el})` 解析），`null`/非元素仍回落 `null`。 |
| 菜单浮层细节 | **TEMP-PENDING（G1/G6）** |
| 折叠态 flyout 收起 | 折叠态展开菜单的「点击 heading 关闭/折叠 flyout」细节简化 | 同上 | 关闭由 Layer 关闭栈 + 面板 heading 按钮承担 |
| rail motion / 焦点接力 | 未移植 | SideNav 折叠动画/焦点子系统未移植（w5-shell 已登记） | 折叠切换无动画（与 SideNav 家族一致） |
| i18n | 已接入 `useComponentTranslator`：`@astryx.sideNav.heading.openMenu`（`{heading}, Open menu`）；`dialogLabel` prop 默认改为 `undefined`（key `@astryx.sideNav.heading.dialogLabel` 随模块注册，最小 Popover 不消费，与官方 `role='none'` 不输出 aria-label 一致） | 无（无 Provider 时英文回退值不变） | 无；parity:dom 5/5 仍 ✅ |

## 未覆盖/后续

- NavMenu（`NavHeadingMenu`/`NavHeadingMenuItem`）移植后，补齐菜单宿主上下文与折叠 flyout 语义；
- `popoverOverlap` 叠压定位（待 Layer 支持）；
- 折叠态 Tooltip 的 hover 延迟/触摸行为（复用已移植 Tooltip，官方 nav 变体差异）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。