# Top Nav Heading

> 状态：**todo** · Tier 5 · 应用骨架与数据 · 官方分类：Navigation / Navigation · 官方源码 `TopNav`（3651 行）

Product/suite/account heading for the TopNav heading slot. Supports smart interaction boundary logic: logo, heading text, superheading/subheading with independent links, and an optional menu popover with automatic chevron indicator.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `logo` | `ReactNode` |  | `` | Logo element to display before the heading text. Can be an image, NavIcon, or any ReactNode. |
| `heading` | `string` |  | `` | Product/app name displayed as the primary heading text. |
| `headingHref` | `string` |  | `` | Link for the heading text (e.g. product home). When no menu is present and this is the only href, the whole heading becomes one clickable link. |
| `superheading` | `string` |  | `` | Text above the heading (e.g. suite name). Rendered in a smaller secondary style. |
| `superheadingHref` | `string` |  | `` | Link for the superheading text (e.g. suite home). When provided alongside a menu, renders as an independent inline link. |
| `subheading` | `string` |  | `` | Text below the heading (e.g. account context). Rendered in a smaller secondary style. |
| `subheadingHref` | `string` |  | `` | Link for the subheading text. When provided alongside a menu, renders as an independent inline link. |
| `headerEndContent` | `ReactNode` |  | `` | Content rendered at the trailing edge of the heading row (e.g. a badge or status indicator). |
| `menu` | `ReactNode` |  | `` | Menu content shown in a popover dropdown. When provided, a chevron indicator appears automatically. Interaction boundary is determined by the presence of hrefs: no hrefs means the whole header is the trigger; with hrefs, links are independent and the chevron area is the trigger. |
| `as` | `LinkComponentType` |  | `` | Custom component to render instead of <a>. Overrides the provider-level default set by LinkProvider. Must accept href, className, style, and children props. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization. Must be a stylex.create() value. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# TopNavHeading 一致性报告

- 官方来源：`packages/core/src/TopNav/TopNavHeading.tsx`（856 行）+ `TopNavHeading.doc.mjs`
- Vue 实现：`packages/core/src/components/TopNav/TopNavHeading.vue`
- 结论：DOM ✅ / 样式 ✅（⚠️ 2 条）/ 行为 ✅（最小实现，见偏差）
- 覆盖：fixtures 6 条（default / super-sub / heading-href / independent-links /
  heading-href-end-content / logo-label）；单测 7 例（menu trigger 打开面板、aria 连线）。
- 已对齐：六条交互边界分支（logo-only / 整标题链接 / 整标题 trigger / 独立链接 + trigger /
  静态独立链接 / 静态无链接）、`aria-label="‹heading›, Open menu"`、`aria-haspopup`、
  `aria-expanded`、`aria-controls`（React `useId` 同形 `_R_0_`）、chevron 元素形态、
  `renderTextContent` 的 super/heading/sub 结构与 link 变体、endContent 位置。

## 已登记偏差

| 位置 | 偏差 | 原因 | 影响 |
| --- | --- | --- | --- |
| 菜单浮层 | **TEMP-PENDING（G1/G15）** |
| 浮层定位 | **TEMP-PENDING（G1/G6）** |
| `NavHeadingCloseContext` / `NavHeadingMenuHostContext` | 未提供（NavMenu 模块未移植） | 官方供 `NavHeadingMenu(Item)` 消费；本批未移植 NavMenu | 传入普通节点无影响；后续移植 NavMenu 时需补 provide |
| i18n | 已接入 `useComponentTranslator`：`@astryx.topNav.heading.openMenu`（`{hasHeading, select, true {{heading}, } other {}}Open menu`，与官方同一 catalog 消息）；`role="menu"` 的 aria-label 为 `heading ?? t('@astryx.topNav.heading.dialogLabel')` | 无（无 Provider 时英文回退值不变） | 无；parity:dom 6/6 仍 ✅ |

## 未覆盖/后续

- 菜单内的 roving tabindex / typeahead / Escape 后焦点返回链（当前 Escape 关闭 + Layer 关栈）；
- `popoverOverlap` 的视觉重叠（待 Layer 支持 anchor-size 叠压参数后补齐）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。