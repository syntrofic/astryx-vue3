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
