# TopNavHeading 一致性报告

本轮交互改动按源码对照记录，本轮未运行验收。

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
| 菜单浮层 | 接入共享安全三角、指针滑动选中、滚动溢出、roving tabindex 和字符搜索 |
| 浮层定位 | 面板使用官方 `anchor-size()` 最小宽度和负边距覆盖触发区 | 源码已接线 | 待浏览器定位验证 |
| `NavHeadingCloseContext` / `NavHeadingMenuHostContext` | 在 Layer 菜单区域内提供上下文 | `NavHeadingMenu` 借用宿主菜单角色，并在选中后关闭 | 源码已接线 |
| i18n | 已接入 `useComponentTranslator`：`@astryx.topNav.heading.openMenu`（`{hasHeading, select, true {{heading}, } other {}}Open menu`，与官方同一 catalog 消息）；`role="menu"` 的 aria-label 为 `heading ?? t('@astryx.topNav.heading.dialogLabel')` | 无（无 Provider 时英文回退值不变） | 无；parity:dom 6/6 仍 ✅ |

## 未覆盖/后续

- 从菜单返回独立 chevron 按钮的焦点和触摸滑动选中待运行验证；
- `popoverOverlap` 在 RTL、窄视口及浮层翻转中的视觉效果待运行验证。

## props API 差异（审计残留说明）

- **`dialogLabel` 移除**：非官方公开 prop；弹层 `role="menu"` 的 `aria-label`
  现与官方一致取 `heading ?? t('@astryx.topNav.heading.dialogLabel')`（catalog
  翻译，无消费方可覆盖入口）。

## 浮层双层结构迁移（2026 浮层所有权对齐，oracle 0b48882）

官方 `usePopover` 的渲染结构是「外层定位 Layer（`layer.render` 创建，拥有定位几何
与 render 级 xstyle/style）+ 内层 `astryx-popover` 表面（usePopover 无条件创建，
拥有稳定契约类、表面视觉、role/aria、hook 级 xstyle）」。本次迁移把 Vue 版从
「Layer 根节点身兼两职」迁回官方双层结构：

- 新增 `Popover/PopoverSurfaceBox.vue` 共享内层表面原语（`astryx-popover` +
  `astryx-<surfaceTarget>` 稳定类、position:relative、背景/圆角/shadow-low、
  可选 padding、role/aria-modal/aria-label/tabIndex 按 role 配置、隐藏兜底关闭按钮）。
- 外层 Layer 不再携带 `astryx-popover`/`astryx-<target>` 类，新增
  `hasEntranceAnimation`（默认 true 不影响 Tooltip/HoverCard 等范围外消费方）；
  迁移消费方传 false 后由 `astryx-layer__no-entrance` 抑制内置入场动画——官方
  useLayer 从不给层容器加动画（`layerAnimations` 注释：anchored layer 自身动画
  在 Chromium 每帧重排）。
- 打开态 DOM 回归测试：`Popover/popoverSurfaceOwnership.test.ts` 断言稳定类/
  内容/role/动画/min-width 的所有权落点（SSR 关闭态只剩哨兵，覆盖不到打开态）。

TopNavHeading 迁移要点：同 SideNavHeading——内层表面 `role: 'none'`、无关闭按钮；
外层保留 `headingPopoverOverlap`（min-width calc(anchor-size(width)+16px) +
负 margin，官方 render xstyle `styles.popoverOverlap`）。
