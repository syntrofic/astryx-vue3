# BreadcrumbItem 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Breadcrumbs/`
  `BreadcrumbItem.tsx`（768 行）+ `BreadcrumbItem.doc.mjs`
- Vue 实现：`packages/core/src/components/Breadcrumbs/`（`BreadcrumbItem.vue`、
  `BreadcrumbItem.types.ts`、`internal.ts`、`BreadcrumbItem.fixtures.ts`、
  `BreadcrumbItem.test.ts`、`breadcrumbContext.ts`）
- 结论：DOM ✅（10 fixtures，0 ❌）/ 样式 ✅（与 Breadcrumbs 合并 18/18 style keys，
  0 ❌）/ 行为 ✅（分支、onClick、menu 打开/键盘/选中关闭/焦点返回、自动当前项）
- 单测：18 用例（`BreadcrumbItem.test.ts`）

## 覆盖

- 常规用例涵盖纯文本、当前项、链接、图标、自定义类名和 `data-testid`。
- `menu-data` 和 `menu-data-supporting-size` 也纳入 SSR 比较。首次打开前，
  触发器的 `aria-controls` 指向尚未挂载的菜单。比较器仅对完整的框架生成 ID
  按首次出现顺序分配编号，保留显式值和多次引用的对应关系。
- 打开后菜单的 `role="menu"`、焦点、Escape 和选中关闭由单测覆盖。
- 无法通过 JSON 传递的分支另行验证。
  - `onClick` 通过单测断言按钮类型及回调。
  - `variant=supporting`：由上下文提供，standalone item 固定 `default`；
    `Breadcrumbs.test.ts` 覆盖 supporting 组合（item 根 `data-variant="supporting"`）。
  - 自定义 `separator` / `#separator`：由 Breadcrumbs 上下文提供，见 Breadcrumbs 报告。

## DOM / 行为对齐要点

- 根 `<li class="astryx-breadcrumb-item" data-variant>`；每项自带前导
  `<span aria-hidden="true">` 分隔符，首项由 `--separator-display:none` 隐藏
  （官方 `:first-child` 条件变量）。
- 默认分隔符 `/` 包一层镜像 span（`[dir=rtl]` 下 `scaleX(-1)`，等价官方
  `rtlStyles.mirror`）；自定义分隔符不加包裹。
- 分支顺序与官方一致：`menu` > `isCurrent` > `href` > `onClick` > 纯文本；
  `isCurrent` 时 `<span aria-current="page">`，纯文本回退 span 也使用强调样式
  （官方 `itemStyles.current` + `currentColor`）。
- `isCurrent == null` 是自动候选：挂载/更新/兄弟变化后检测「最后一项且无显式
  `aria-current`」，把 `aria-current="page"` 写到**内容元素**（链接/按钮/span）而非
  `<li>`；显式 `isCurrent=false` 退出自动检测。Vue 版额外用 MutationObserver
  观察父 `<ol>`（补偿 Vue 子组件在「仅兄弟变化」时不一定重渲染的差异）。
- 菜单：`button[aria-haspopup=menu][aria-expanded][aria-controls][id]` +
  `themeProps('breadcrumb-item-menu-trigger', {variant})` + `Icon chevronDown xsm inherit`；
  `role="menu"` 弹层 `aria-labelledby=triggerId`，行复用公开 DropdownMenu 组件 +
  `DropdownMenuContext`（closeMenu/menuSize），键盘用公开 `useMenuKeyboard`
  （等价官方 `useListFocus` + `useTypeahead` 子集，`wrap:false`）。
- `menuSize` 默认由变体推断（supporting → sm，否则 md），经上下文交给菜单行。
- `menu` 与 `href`/`onClick` 互斥的开发期警告（官方 `useDevWarning`，逐条同文案）。
- 样式：18 个 style key 全量复制（itemStyles.*/menuStyles.*，含 firstThatWorks
  的 vh/dvb 两条 `max-height`、`--_dropdown-menu-*` 变量、RTL 镜像、focus-visible
  外圈 longhand）。

## 已登记偏差

1. **`menu` 的 ReactNode 分支 → `#menu` 插槽**（数组分支用同官方语义的
   `renderDropdownItems` 子集，DOM 逐节点一致）。
2. **`useMenuPress`（TEMP-PENDING，G1）**：按住滑过行选中/触摸按下反馈未接线——手势内核已落地（`composables/gestures`），菜单级 `useMenuPress` hook 未移植；前置：G1 菜单手势 hook。
3. **`useMenuOverflow`（TEMP-PENDING，G1）**：菜单触摸滚动测量未接线（G1：`useMenuOverflow` + 测量内核）；CSS 的
   `overflow-y:auto` 与 `max-height`（含官方两条 firstThatWorks 值）已完整实现。
4. **`AppShell` 移动抽屉自动关闭（TEMP-PENDING，G4）**：`useCloseMobileDrawerOnActivate` 未移植；前置：G4 移动抽屉/adaptive 接线。
   依赖 TopNav/SideNav 的 drawer render-mode 上下文（未移植），当前不关闭抽屉。
5. **`useInteractionModalityTracking`**：菜单行最后一输入模态跟踪未移植（官方用于
   focus/hover 高亮判定）；键盘导航本身不受影响。
6. **layer-scoped context**：用普通 provide/inject + 官方默认值（与 DropdownMenu
   的登记一致）。
7. **`xstyle` 形态**：官方 StyleX 类 → Vue 内联样式（ADR-5）。

## 未覆盖 / 后续

- 菜单触摸、溢出处理和移动抽屉自动关闭仍需独立验证。
