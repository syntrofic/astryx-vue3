# Side Nav Collapse Button

> 状态：**todo** · Tier 5 · 应用骨架与数据 · 官方分类：Navigation / Navigation · 官方源码 `SideNav`（3969 行）

Toggle button for sidenav collapse. Place inside SideNav (reads context automatically) or outside it (hand the same controlled collapsible config to both). Renders as an icon-only ghost button by default.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `collapsible` | `{isCollapsed: boolean, onCollapsedChange: (isCollapsed: boolean) => void, defaultIsCollapsed?: boolean, hasButton?: boolean, buttonLabel?: string}` |  | `` | The same controlled collapsible config passed to SideNav, with all its keys. Only needed when the button is rendered outside the sidenav, where collapse context cannot reach it. |
| `handleRef` | `RefObject<SideNavImperativeCollapseHandle \| null>` |  | `` | Deprecated. Imperative collapse handle from SideNav; pass collapsible instead. |
| `label` | `string` |  | `` | Custom button label. When provided, renders as a text button with chevron. When omitted, renders icon-only. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `` | Button size. Defaults to the size its container cascades ('sm' inside a SideNav footer) and to 'md' with no container. Set it when the button sits outside a sized container and has to match its neighbours. |
| `children` | `ReactNode` |  | `` | Custom button content. Overrides the default chevron icon and label. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。