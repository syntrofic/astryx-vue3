# Timestamp 一致性报告

- 官方来源：`src/Timestamp/Timestamp.tsx`（602 行）+ `formatInstant.ts`（253）+ `formatRelativeTime.ts`（96）+ `tooltipEntries.ts`（255）+ `TimestampHoverCard.tsx`（353）+ `Timestamp.doc.mjs`
- Vue 实现：`packages/core/src/components/Timestamp/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅（12 格式、auto 阈值、相对/绝对/auto、live、悬停卡片含多时区行与复制均已移植）
- 覆盖：fixtures 27 条（SSR 关闭态）：全部 12 种 `format`、auto 阈值、timezoneID、isTimezoneShown、tooltipEntries、isLive、type/size/color/weight、data-testid、invalid value（不渲染 DOM）
- 单测 41 例：SSR 全格式（含 persian Provider 历法）+ 客户端时钟/aria + 悬停卡片（默认行/多时区行/焦点打开/aria-controls/复制按钮/打开中内容随 props 更新）+ `formatTooltipLines`（zoneName/shouldShowZoneName/zoneKey 语义）

## parity:css

`keys 11 · ✅ 11 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅`

`TimestampHoverCard` 的 `dl` / `row` / `label` / `value` / `valueCells` / `action` /
`labelValueAction` / `labelValue` / `valueAction` / `gridTemplates.value` 全部由
`TimestampHoverCardContent.vue` 的 `<dl>` 标记真实渲染，原先的
`parity-css.config.json` n/a 登记（未移植子系统保留声明面）已随实现落地删除。

## parity:dom

`fixtures 27 / ❌ 0`：SSR 关闭态与官方逐节点一致（官方 `Suspense fallback={null}`
不输出卡片；Vue 版卡片在客户端 `onMounted` 之后才渲染，SSR 输出零差异）。

## 已登记偏差

| # | 位置 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | 卡片加载方式 | 官方 `React.lazy` + `Suspense` 按需加载卡片 chunk；Vue 版静态导入、客户端挂载后渲染 | 无 DOM/行为差异，失去代码分割（首包略大） |
| 2 | Escape 关闭后的焦点 | 沿用 HoverCard 的已登记裁剪：Escape 后不把焦点还给 `<time>` | 键盘用户需重新 Tab 到时间 |
| 3 | 复制按钮 tooltip | 官方 `IconButton` 的 tooltip 由 Button 的 Tooltip 子系统渲染（关闭态惰性哨兵）；Vue 版复用已移植的 Button tooltip 接线 | 无（SSR 卡片不输出，交互态 DOM 由 Button 单测覆盖） |

已消除的旧偏差：卡片接线（此前 TEMP-PENDING：缺 `useHoverCard` 低层 API +
`formatTooltipLines`）、`aria-controls` 连线（卡片存在后按官方
`labelledTriggerAttributes` 语义只在打开时输出）。

## 未覆盖 / 后续

- 历法已接入：`Timestamp` 经 `useCalendarSystem()` 读取 Provider calendar，可见绝对日期、relative aria-label、默认 hover 行与 `tooltipEntries` 的 date-bearing 行均使用同一历法；`formatCalendarInstant` 复用共享 `i18n/calendarSystem` 的非 gregory 历法引擎。`time` / relative / `system_*` / `unix_seconds` 按官方保持历法中立。
- `useFieldStatusAnnouncement` / live region 未使用（显示型组件）。
