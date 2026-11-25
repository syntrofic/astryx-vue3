# Banner

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Feedback & Status / Banner · 官方源码 `Banner`（895 行）

Banner shows a persistent message at the top of a page or section. Use it for form errors, system updates, maintenance notices, or success confirmations that the user needs to see until they act on it.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `status` | `'info' \| 'warning' \| 'error' \| 'success'` | ✅ | `` | Status type controlling icon and color. |
| `title` | `ReactNode` | ✅ | `` | Title text or ReactNode displayed in the header. |
| `description` | `ReactNode` |  | `` | Description text rendered below the title in the header. |
| `icon` | `ReactNode` |  | `` | Override the default status icon. |
| `isDismissable` | `boolean` |  | `false` | Whether the banner can be dismissed by the user. |
| `onDismiss` | `() => void` |  | `` | Called when the dismiss button is clicked; banner hides itself regardless of whether this is provided. |
| `dismissLabel` | `string` |  | `` | Accessible name and visible tooltip for the dismiss button (pass it already translated). Defaults to "Dismiss <title>" for a string title, so stacked banners are distinguishable; set it when the title is a ReactNode. |
| `endContent` | `ReactNode` |  | `` | Action content rendered in the header area, end-aligned. Wraps to its own row below the text when the header is too narrow to hold both. |
| `container` | `'card' \| 'section'` |  | `'card'` | Container type: card has border-radius; section is full-width with no border-radius for page-level use. |
| `elevation` | `'none' \| 'low' \| 'med' \| 'high'` |  | `'none'` | Resting shadow depth. Use for a floating banner that hovers above content; `none` is the default inline banner. A `card`-container banner rounds its shadow to match. |
| `children` | `ReactNode` |  | `` | Content rendered in the card-background area below the colored header. Sits behind an expand/collapse toggle unless `collapsible={false}`. |
| `collapsible` | `boolean \| {defaultIsOpen?: boolean; isOpen?: boolean; onOpenChange?: (isOpen: boolean) => void}` |  | `true` | Whether the content area (children) sits behind an expand/collapse toggle in the header. On by default, starting collapsed. `false` opts out: children are always visible with no toggle. `{defaultIsOpen: true}` starts open; `{isOpen, onOpenChange}` is controlled. Takes the same CollapsibleConfig as Collapsible. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`banner`、`alert`、`notification`、`callout`、`notice`、`status`、`message`、`info`、`warning`、`error`、`success`、`toast`

## Vue 用法

# Banner（持久状态横幅）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Banner/Banner.tsx)
> `src/Banner/Banner.tsx`（895 行）+ `useCollapsible` + `edgeCompensation.stylex.ts` + `index.ts`。
> 一致性报告：[docs/parity/Banner.md](../../../../../docs/parity/Banner.md)。

持久状态通知横幅（info / warning / error / success）：头部彩色状态背景 + 可选描述 + 可选操作 +
可折叠内容区 + 可关闭。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Banner.vue` | SFC + `<style>` |
| `Banner.types.ts` | `BannerStatusMap` / `BannerStatus` / `BannerContainerMap` / `BannerContainer` / `CollapsibleConfig` / `BannerProps` |
| `Banner.fixtures.ts` | 28 条 fixtures（4 状态 + 未知回落 + 描述/图标/容器/海拔/内容区/alert/endContent + 内置控件 tooltip 5 条） |
| `Banner.test.ts` | 27 个用例（含可折叠/关闭行为） |
| `index.ts` | 导出组件与类型 |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `status`（必填） | `status` | 反射 `data-status`；未知状态回落基础视觉（无图标、无状态底色） |
| `title: ReactNode`（必填） | `title?: string \| number` + **`title` 插槽** | — |
| `description?: ReactNode` | `description?: string \| number` + **`description` 插槽** | 空串视为不渲染 |
| `icon?: ReactNode` | `icon?: string \| number` + **`icon` 插槽** | 自定义图标用 aria-hidden 包裹 div |
| `isDismissable?: boolean`（默认 false） | `isDismissable` | 内部管理 dismissed；关闭前把焦点还给进入前的元素 |
| `onDismiss?: () => void` | **`@dismiss` 事件** | ADR-5 回调 → emit |
| `dismissLabel?: string` | `dismissLabel` | 默认 "Dismiss {title}"（title 为字符串时） |
| `endContent?: ReactNode` | `endContent?: string \| number` + **`end-content` 插槽** | 头部 end 区操作 |
| `container?: 'card' \| 'section'`（默认 card） | `container` | 反射 `data-container` |
| `elevation?: 'none'\|'low'\|'med'\|'high'`（默认 none） | `elevation` | 反射 `data-elevation` |
| `collapsible?: boolean \| CollapsibleConfig`（默认 true） | `collapsible` | 默认开、初始收起；`false` 常驻；`{isOpen,onOpenChange}` 受控 |
| `role` | `role` | `role="alert"` 时 role 与 `aria-*` 移到消息元素 |
| `xstyle` | `xstyle` | 合并进根元素内联样式 |

> 事件：`@dismiss`（无参数）、`@open-change(isOpen)`（与 `collapsible.onOpenChange` 同时触发，二者都在时都调用）。

## DOM / 主题契约

```html
<div class="astryx-banner-frame" data-container="card" data-elevation="none">
  <div class="astryx-banner" data-container="card" data-status="info">
    <span aria-hidden="true" data-status="info" class="astryx-icon astryx-banner-icon" …>…</span>
    <div class="astryx-banner-message">
      <div class="astryx-banner-title">Title</div>
      <div class="astryx-banner-description">Description</div>
    </div>
    <div class="astryx-banner__end-area" style="--astryx-banner-edge-start:…;--astryx-banner-edge-end:…">
      …endContent / toggle Button / close Button…
    </div>
  </div>
  <div class="astryx-banner-content" data-container="card" data-status="info">…children…</div>
</div>
```

- 主题 target 类：`.astryx-banner-frame`、`.astryx-banner`、`.astryx-banner-icon`、`.astryx-banner-message`、
  `.astryx-banner-title`、`.astryx-banner-description`、`.astryx-banner-content`、`.astryx-banner-close`；
- `data-container`/`data-elevation`/`data-status` 逐字符反射；状态底色/文字来自 `--color-*-muted` / `--color-on-*-muted`；
- end 区承载操作/开关/关闭按钮；edge-comp 用 `:has(> [data-astryx-edge-comp]:first/last-child)` 负 margin；
- `role="alert"`：根元素不输出 role，role 与 `aria-*` 落在消息元素；操作/内容区不参与播报；
- 内置控件复用 `Button` / `Icon` / `Tooltip`（官方同款组合）。

## 已登记偏差

1. `<p>` → 官方已改成 `<div>`；Vue 同 `<div>`。
2. title/description icon/endContent 的富内容用插槽（官方 ReactNode props），标量仍可用 prop（parity fixtures 形态）。
3. 关闭/展开按钮的 tooltip 由 Button 的 `tooltip` prop 承接（Button 侧已接线：SSR 输出悬空
   `aria-describedby` + 惰性 `<template>` 哨兵，客户端 hover/focus 渲染提示表面）；见
   `docs/parity/Button.md` 的「tooltip 的 SSR 注入」与 `docs/parity/Banner.md`。
4. 内部类 `astryx-banner__*`（官方只有哈希类）。
5. 官方标题与描述之间有一个空格文本节点（供主题单行布局使用）；Vue 模板以条件文本节点复刻，
   归一化后不影响 parity。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Banner  # 31/31 ✅
node scripts/parity/parity-dom.mjs Banner                         # 28/28 ✅
node scripts/parity/parity-css.mjs Banner                         # keys 30 · ✅30 · ❌0
```

## 一致性

# Banner 一致性报告

- 官方来源：`packages/core/src/Banner/Banner.tsx`（895 行）+ `useCollapsible` + `edgeCompensation.stylex.ts` + `index.ts`
- Vue 实现：`packages/core/src/components/Banner/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**
- 覆盖：`Banner.fixtures.ts` 28 条；4 状态 + 未知状态回落、title only / +description / 空描述、默认/自定义图标、
  card/section、4 档 elevation、`collapsible={false}` + children 内容区、role=alert 的 role/aria 迁移、endContent、数字标题、meta attrs，
  以及内置控件（Button tooltip）的 5 条分支：`is-dismissable`、`collapsible-with-content`、
  `collapsible-dismissable`（w9-parity-ids 撤回的 3 条已回归）、`collapsible-default-open`（展开态内容 id + aria-controls）、
  `dismissable-non-string-title`（非字符串 title → 关闭按钮 tooltip 与可访问名相同）
- 验收命令与结果（2026-11-24，w9-button-tooltip 复测）：
  - `node scripts/parity/parity-dom.mjs Banner` → fixtures ✅ 28 / ❌ 0
  - `node scripts/parity/parity-css.mjs Banner` → keys 30 · ✅ 30 · ⚠️ 0 · ❌ 0
  - `node_modules/.bin/vitest run packages/core/src/components/Banner` → 31/31 ✅

## DOM / 主题契约一致性

- 根 `.astryx-banner-frame` + `data-container`/`data-elevation`（始终输出）；头部 `.astryx-banner` + `data-container`/`data-status`；
  内容区 `.astryx-banner-content` + `data-container`/`data-status`；标题/描述/消息/图标 target 类逐字符一致 ✅
- 默认状态图标：`Icon` 直接作为 flex item（`astryx-icon … astryx-banner-icon` + `data-status`），自定义 icon 用
  `aria-hidden` 包裹 div ✅
- 未知状态：无图标、无状态底色（`hasStatusStyle` 回落）但 `data-status` 照常输出 ✅
- `role="alert"`：根元素无 role；`role` 与 `aria-live` 落在 `.astryx-banner-message`（操作区不播报）✅
- `collapsible={false}` + children：内容区常驻、无 `aria-expanded`/开关 ✅
- end 区 edge-comp：内联 2 个自定义属性（值 `calc(-1 * var(--spacing-2))`）+ `:has(> [data-astryx-edge-comp]…)` 负 margin ✅

## 样式映射（逐条照抄官方 `styles` + `statusStyles` + `statusControlStyles` + `elevationStyles` + `edgeCompSlot`）

| 官方 key | 要点 |
| --- | --- |
| `root` / `rootElevatedCard` | flex column + `font-family: inherit`；elevated card 圆角 `var(--_banner-radius, var(--radius-container))` |
| `header` / `headerCardStandalone` / `headerCardWithContent` / `headerCentered` | padding/row-gap/column-gap + 卡片圆角四角/上两角 + 单行居中 |
| `headerContent` / `headerContentWithEndContent` | flex column、`flex: 1`、`min-width: 0`、`flex-basis: 8rem` |
| `title` / `description` / `statusForeground` | 字号/字重/行高/颜色 + `overflow-wrap: anywhere` + `--_astryx-text-overflow-wrap: anywhere` |
| `iconWrapper` / `icon` | flex + `flex-shrink: 0` |
| `endArea` | flex wrap + `margin-inline-start: auto` + 负 block margin |
| `contentArea` / `contentAreaCard` | 卡片背景 + 三边边框 + 底部圆角 |
| `chevron` / `chevronExpanded` | transform 过渡（reduced-motion 0）+ rotate(180deg) |
| `statusStyles.*` | `--color-*-muted` / `--color-on-*-muted` + forced-colors CanvasText 轮廓 |
| `statusControlStyles.*` | 内置 Button 的 `--color-text-primary` 覆写（4 个状态） |
| `elevationStyles.*` | none / `--shadow-low` / `--shadow-med` / `--shadow-high` |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| （无）内置控件 tooltip 已随 Button 接线完成 | — | 关闭/展开按钮的 `aria-describedby`、惰性 `<template>` 哨兵与浮层行为均与官方一致 |
| 富 ReactNode props 映射为同名插槽 | ADR-5 | 标量 props（parity fixtures 形态）行为一致 |
| 内部类 `astryx-banner__*` | ADR-1 | 不承诺稳定；主题契约在 8 个 `.astryx-banner*` target 类 + data-* |
| title/description 间的空格文本节点 | 官方为 Flex 单行主题保留 | Vue 用条件文本节点复刻，归一化后不影响 parity |

## 内置控件（Button tooltip）的 SSR 注入

官方 Banner 给两个内置按钮传 `tooltip`（`Banner.tsx:767-820`）：展开/收起按钮的 tooltip 与可访问名
相同（都是 "Expand"/"Collapse"），关闭按钮的 tooltip 是 "Dismiss" 而可访问名是
"{dismiss} {title}"（非字符串 title 时两者相同）。因此 SSR 分别为：

| fixture | React（官方） | Vue | 结果 |
| --- | --- | --- | --- |
| `is-dismissable` | 关闭按钮 `aria-describedby` + 1 个 `<template>` | 同 | ✅ |
| `collapsible-with-content` | 开关按钮**无** describedby + 1 个 `<template>` | 同 | ✅ |
| `collapsible-dismissable` | 开关（无 describedby）+ 关闭（有 describedby）+ 2 个 `<template>` | 同 | ✅ |
| `collapsible-default-open` | 内容区 `id` + 开关 `aria-controls` 指向它 | 同（L2 按文档顺序归一化 id） | ✅ |
| `dismissable-non-string-title` | 关闭按钮无 describedby + 1 个 `<template>` | 同 | ✅ |

这正是 w9-parity-ids 撤回的 3 条 fixture 被撤回的原因（当时 Vue Button 的 tooltip 注入是
（当时 Button 的 tooltip 注入尚未接线，真实缺口而非归一化问题）；Button 接线后全部转绿，并额外锁定 2 条边界分支。
实现与 id 归一化说明见 `docs/parity/Button.md`「tooltip 的 SSR 注入」。

## 未覆盖 / 后续

- 内置控件的 tooltip **浮层交互**（hover 后 hint 出现/关闭）继承 Tooltip 子系统的裁剪版语义
  （触摸手势细节、按住 pin/播报未移植，见 `docs/parity/Tooltip.md`）；SSR/DOM 与 ARIA 连线已逐字符一致。
- 关闭/展开的交互行为（emit dismiss、焦点返还、可折叠受控/非受控）由 `Banner.test.ts` 覆盖。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。