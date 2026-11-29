# SideNavHeading 一致性报告

本轮交互改动按源码对照记录，本轮未运行验收。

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
| 菜单浮层 | 共享安全三角、滚动溢出、指针滑动选中、roving tabindex 与字符搜索 | 折叠按钮使用原生 invoker；展开菜单只在菜单项区域跟踪按压 | 源码已接线 |
| 折叠态 flyout 收起 | 折叠态展开菜单的「点击 heading 关闭/折叠 flyout」细节简化 | 同上 | 关闭由 Layer 关闭栈 + 面板 heading 按钮承担 |
| 折叠焦点接力 | SideNav 折叠时按可访问名称匹配替换后的标题控件，找不到时回退到折叠按钮或保留行 | Vue 提交后调用共享焦点归还工具 | 仅当原焦点脱落时移动 |
| i18n | 已接入 `useComponentTranslator`：`@astryx.sideNav.heading.openMenu`（`{heading}, Open menu`）；`dialogLabel` prop 默认改为 `undefined`（key `@astryx.sideNav.heading.dialogLabel` 随模块注册，最小 Popover 不消费，与官方 `role='none'` 不输出 aria-label 一致） | 无（无 Provider 时英文回退值不变） | 无；parity:dom 5/5 仍 ✅ |

## 未覆盖/后续

- 标题内的 `NavHeadingMenu` 使用宿主菜单角色。折叠时选中即关闭，展开时沿用独立的外部释放关闭回调。
- 展开浮层使用官方叠压偏移，折叠浮层位于触发器下方。定位和焦点交接待运行验证。
- 折叠态 Tooltip 的 hover 延迟/触摸行为（复用已移植 Tooltip，官方 nav 变体差异）。

## props API 差异（审计残留说明）

- **`dialogLabel` 移除**：非官方公开 prop；官方经
  `usePopoverInternal({dialogLabel: t('@astryx.sideNav.heading.dialogLabel')})`
  内部取 catalog 翻译（`role='none'` 时不消费），本地同款移除公开 prop，
  弹层 `role="menu"` 仍用 `heading` 作 `aria-label`。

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

SideNavHeading 迁移要点：
- 两个 Layer 分支（below/overlap）内容均包入内层表面：`role: 'none'`、
  无关闭按钮、无 surfaceTarget；外层保留 `headingPopoverBelow/Overlap` xstyle
  （min-width/负 margin，官方 render xstyle `styles.popover/popoverOverlap`）。
- 移除了外层 Layer 上错误的字面量 `role="none"`（官方 role:'none' 不产出 role）。
