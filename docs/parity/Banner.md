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
| 内置控件提示 | 复用 Button 的名称去重 | 关闭与展开按钮保留可见提示，避免重复朗读。 |
| 富 ReactNode props 映射为同名插槽 | ADR-5 | 标量 props（parity fixtures 形态）行为一致 |
| 内部类 `astryx-banner__*` | ADR-1 | 不承诺稳定；主题契约在 8 个 `.astryx-banner*` target 类 + data-* |
| title/description 间的空格文本节点 | 官方为 Flex 单行主题保留 | Vue 用条件文本节点复刻，归一化后不影响 parity |

## 内置控件（Button tooltip）的 SSR 注入

0.7.23 的 Banner 让关闭按钮使用包含匹配。例如 `Dismiss Update` 已经包含 `Dismiss`，
因此按钮有可见提示，但不追加描述 ID，也不输出隐藏描述副本。展开和收起按钮的提示与名称相同。
两类按钮各保留一个 `<template>` 供浮层首次展示时使用。

| fixture | React（官方） | Vue | 结果 |
| --- | --- | --- | --- |
| `is-dismissable` | 关闭按钮无额外描述，1 个 `<template>` | 同 | ✅ |
| `collapsible-with-content` | 开关按钮**无** describedby + 1 个 `<template>` | 同 | ✅ |
| `collapsible-dismissable` | 开关及关闭按钮均无额外描述，2 个 `<template>` | 同 | ✅ |
| `collapsible-default-open` | 内容区 `id` + 开关 `aria-controls` 指向它 | 同（L2 按文档顺序归一化 id） | ✅ |
| `dismissable-non-string-title` | 关闭按钮无 describedby + 1 个 `<template>` | 同 | ✅ |

早期撤回的 3 条用例在接入 Button 后已恢复。当前描述规则见 [Button](Button.md)。

## 未覆盖 / 后续

- 真实触摸动作及辅助技术播报需要真机复核。提示交互由 [Tooltip](Tooltip.md) 处理。
- 关闭/展开的交互行为（emit dismiss、焦点返还、可折叠受控/非受控）由 `Banner.test.ts` 覆盖。
