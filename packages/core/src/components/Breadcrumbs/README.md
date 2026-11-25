# Breadcrumbs（面包屑导航）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Breadcrumbs/)
> `Breadcrumbs.tsx`（174 行）、`BreadcrumbItem.tsx`（768 行）、`Breadcrumbs.doc.mjs`、
> `BreadcrumbItem.doc.mjs`、`index.ts`。
> 一致性报告：[docs/parity/Breadcrumbs.md](../../../../../docs/parity/Breadcrumbs.md)、
> [docs/parity/BreadcrumbItem.md](../../../../../docs/parity/BreadcrumbItem.md)。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Breadcrumbs.vue` | 容器：`<nav aria-label>` + `<ol>`，provide variant/separator 上下文 |
| `BreadcrumbItem.vue` | 单项：前导分隔符 + 链接/按钮/当前项/纯文本分支 + 菜单触发器/弹层 + 自动当前项 |
| `Breadcrumbs.types.ts` | `BreadcrumbsProps` / `BreadcrumbsVariant` / `BreadcrumbsVariantMap` |
| `BreadcrumbItem.types.ts` | `BreadcrumbItemProps` |
| `breadcrumbContext.ts` | `BreadcrumbContextKey` / `useBreadcrumbContext` / 官方默认值 |
| `internal.ts` | 渲染原语：`RenderNode` / `SlotRenderer` / `BreadcrumbItemContent` / `BreadcrumbMenuContent`（复用公开的 DropdownMenu 行组件重写 `renderDropdownItems` 数据映射） |
| `Breadcrumbs.fixtures.ts` | parity:dom 输入 9 条 |
| `BreadcrumbItem.fixtures.ts` | parity:dom 输入 10 条 |
| `Breadcrumbs.test.ts` | 9 用例：SSR 结构/变体/label/attrs + 上下文/分隔符/插槽/ref |
| `BreadcrumbItem.test.ts` | 18 用例：SSR 各分支 + onClick + menu 交互/结构/焦点 + 自动当前项 |
| `index.ts` | 导出组件/类型 + 官方 `Breadcrumb*` DropdownMenu 别名 |

## DOM 契约

```html
<!-- 官方 SSR（default，真实 item 组合） -->
<nav aria-label="Breadcrumb" class="astryx-breadcrumbs" data-variant="default">
  <ol class="astryx-breadcrumbs__list">                       <!-- 仅内部类 -->
    <li class="astryx-breadcrumb-item" data-variant="default">
      <span aria-hidden="true" class="astryx-breadcrumb-item__separator">
        <span class="astryx-breadcrumb-item__separator-glyph">/</span>
      </span>
      <a class="astryx-breadcrumb-item__link" href="/">Home</a>
    </li>
    <li class="astryx-breadcrumb-item" data-variant="default">
      <span aria-hidden="true" class="astryx-breadcrumb-item__separator">…</span>
      <span class="astryx-breadcrumb-item__content astryx-breadcrumb-item__content--strong"
            aria-current="page">My Project</span>
    </li>
  </ol>
</nav>
```

- 根 `themeProps('breadcrumbs', {variant})` → `.astryx-breadcrumbs` + **始终输出**
  `data-variant`（默认 `default` 也输出）。
- item 根 `themeProps('breadcrumb-item', {variant})` → `.astryx-breadcrumb-item` + `data-variant`
  （由 Breadcrumbs 上下文继承）。
- 每个 item **自带前导分隔符**（`aria-hidden="true"`），首项由 CSS
  `--separator-display: none` 隐藏（等价官方 `:first-child`）。
- 默认斜杠包一层 RTL 镜像 span（官方 `rtlStyles.mirror`：`[dir=rtl]` 下 `scaleX(-1)`）；
  自定义分隔符不额外包裹。
- 当前项：`isCurrent` → `<span aria-current="page">`；未显式给出时，最后一项在
  **客户端挂载后**由 DOM 检测补 `aria-current="page"`（官方 `useEffect` 无 deps 的语义）。
- 交互分支：`menu` > `isCurrent` > `href`（`<a>`）> `onClick`（`<button type="button">`）> 纯文本 `<span>`。
- 菜单触发器：`button[aria-haspopup="menu"][aria-expanded][aria-controls][id]` +
  `themeProps('breadcrumb-item-menu-trigger', {variant})` + `Icon chevronDown xsm inherit`；
  关闭态在 `<li>` 末尾保留 Layer 的惰性 `<template>` 哨兵（与官方 SSR 一致）。

## API 映射

| 官方 | Vue 版 |
| --- | --- |
| `children` | 默认插槽 |
| `separator: ReactNode`（默认 `'/'`） | `separator` prop（字符串/数字）或 `#separator` 插槽 |
| `variant` / `label` | 同名 |
| `xstyle` / `className` / `style` / 其余 attrs | `xstyle` → 普通 CSS 对象；attrs 透传（`data-*` 等） |
| `ref` | `defineExpose({el})` |
| item `children` | 默认插槽 |
| item `startIcon: ReactNode` | `startIcon` prop（字符串/数字/VNode）或 `#start-icon` 插槽 |
| item `menu: DropdownMenuOption[] \| ReactNode` | `menu` 数据数组 prop 或 `#menu` 插槽 |
| item `as` / `href` / `onClick` / `isCurrent` / `menuSize` | 同名 |
| item `onClick(e)` | 同名（原生 `MouseEvent`） |
| 复合导出 `BreadcrumbMenuItem` 等 | `index.ts` 从 DropdownMenu 公开入口转出同名别名 |

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 |
| --- | --- | --- |
| i18n（`t('@astryx.breadcrumbs.label')`） | ✅ 已接线（2026-11-25） | `useComponentTranslator` + `generated-english/Breadcrumbs`；无 Provider 时回退官方英文 `'Breadcrumb`b'`（与 Link 的 `newTabLabel` 同策略，TEMP-PENDING 接线）。 |
| `useMenuPress`（按住滑过行选中/按下反馈） | **TEMP-PENDING（G1）** | 未移植：菜单行仍可点击/键盘激活，但触摸滑过选中行为缺失。 |
| `useMenuOverflow`（触摸滚动测量） | **TEMP-PENDING（G1）** | 未移植：菜单内容溢出时走 CSS `overflow-y:auto` + `max-height`（官方样式声明已完整照抄），无 `menuTouchActionStyles` 的滚动/适配类。 |
| `useListFocus` / `useTypeahead` | 等价实现 | 使用公开 `useMenuKeyboard`（方向键/Home/End/typeahead/Enter/Space 激活/Escape/Tab 关闭），`wrap:false` 与官方一致。 |
| `AppShell` 移动抽屉自动关闭 | **TEMP-PENDING（W10-A10）** | `useCloseMobileDrawerOnActivate` 依赖 TopNav/SideNav 的 drawer render-mode 上下文（尚未移植）；当前不关闭抽屉。 |
| layer-scoped context | 实现方式 | 用普通 provide/inject + 官方默认值（与 DropdownMenu 的登记一致）；面包屑不跨层渲染内容，实际无影响。 |
| `xstyle` 的动态样式形态 | 实现方式 | 官方 `xstyle` 是 StyleX 类；Vue 版按 ADR-5 落为内联样式，主题契约类/`data-*` 不受影响。 |
| 菜单的 SSR parity | 未覆盖 | 官方 SSR 触发器 `aria-controls` 指向关闭态未渲染的菜单 id（悬空 id token），parity 归一化按原样比较两框架生成值必然不同 → menu 分支由单测覆盖（见 BreadcrumbItem 报告）。 |

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Breadcrumbs   # 27 passed（2 文件）
node scripts/parity/parity-css.mjs Breadcrumbs                          # keys 18 · ✅ 18 · ❌ 0
node scripts/parity/parity-dom.mjs Breadcrumbs BreadcrumbItem           # fixtures ✅ 19 / ❌ 0
node scripts/audit-contract.mjs                                         # Breadcrumbs 无阻塞项
```
