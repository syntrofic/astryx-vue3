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
