# Timestamp

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Content / Timestamp · 官方源码 `Timestamp`（1576 行）

Timestamp formats a date or time value into human-readable text. Use it to show when something was created, updated, or is scheduled; picking relative for recency, absolute for precision, or auto to let the component decide.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `string \| number` | ✅ | `` | The date/time to display. Accepts Unix timestamps (seconds) or ISO 8601 strings. |
| `format` | `'relative' \| 'relative_short' \| 'auto' \| 'date' \| 'date_long' \| 'date_weekday' \| 'date_time' \| 'time' \| 'system_date' \| 'system_date_time' \| 'system_time' \| 'unix_seconds'` |  | `'auto'` | Display format. 'relative' uses the locale's native long relative-time wording ('2 hours ago' in English), 'relative_short' uses its narrow pattern ('2h ago' in English) for compact surfaces, 'date' shows 'Mar 21, 2025', 'date_long' shows 'March 21, 2025', 'date_weekday' shows 'Wed, Mar 21, 2025', 'date_time' shows 'Mar 21, 2025, 2:51 PM', 'time' shows '2:51 PM', 'system_*' variants use ISO-style formatting, 'unix_seconds' shows the Unix time in whole seconds since the epoch (an absolute, zone-independent value), 'auto' switches from relative to date_time based on recency. Absolute formats never read the current time. 'relative', 'relative_short' and 'auto' read it on the client only: a server render or static prerender shows the full date and time in UTC, labelled, and the client switches to the format's normal output after hydration. Date-bearing formats ('date', 'date_long', 'date_weekday', 'date_time', and the full date in the hover card and the accessible name) use the InternationalizationProvider calendar, such as calendar="persian"; 'time', the relative formats, 'system_*', and 'unix_seconds' do not change. |
| `timezoneID` | `string` |  | `` | IANA time zone the absolute formats render in, such as 'UTC' or 'America/Los_Angeles'. Omit (or pass 'local') for the viewer's own zone. An explicit zone renders identically on the server and the client, so it is the way to show an absolute time without a hydration mismatch; relative formats' visible text ignores it, while configured tooltipEntries rows still follow it. An unknown identifier warns once in development and falls back to the viewer's zone. |
| `autoThreshold` | `number` |  | `604800` | Threshold in seconds for 'auto' format to switch from relative to date_time. |
| `hasTooltip` | `boolean` |  | `true` | Whether to show a copyable hover card with the full date/time on hover or keyboard focus. Applies to relative timestamps and to any format once tooltipEntries is configured. |
| `tooltipEntries` | `ReadonlyArray<{timezoneID?: string; format?: TimestampTooltipFormat; label?: string; isCopyable?: boolean}>` |  | `` | Lines to show on hover, so one instant can be read (and optionally copied) in several time zones and/or formats at once. Each entry is one line, in the order given. An entry without timezoneID follows the Timestamp timezoneID when set, else the viewer's zone; 'local' always means the viewer's zone; format defaults to the full absolute style and also accepts 'full' alongside every non-relative TimestampFormat. Rows are read-only unless they set isCopyable (default false); copyable rows show a copy button in a dedicated trailing action column so buttons align, and the column is only present when some row is copyable. With no entries the card shows a single default row with the full absolute time, which is copyable. Configuring entries also attaches the surface to absolute formats, which otherwise have none. |
| `isTimezoneShown` | `boolean` |  | `false` | Whether to append the timezone abbreviation to the visible text. Applies to the date_time and time formats; system_* formats stay machine-readable and never carry one. Use tooltipEntries to control the tooltip's time zones. |
| `isLive` | `boolean` |  | `false` | Whether the relative time should update live (e.g. "2 min ago" → "3 min ago"). |
| `type` | `'body' \| 'large' \| 'label' \| 'supporting' \| 'code' \| 'display-1' \| 'display-2' \| 'display-3' \| 'inherit'` |  | `'supporting'` | Semantic text type from Text. Determines size, weight, and line-height. |
| `size` | `'4xs' \| '3xs' \| '2xs' \| 'xsm' \| 'sm' \| 'base' \| 'lg' \| 'xl' \| '2xl' \| '3xl' \| '4xl'` |  | `` | Explicit font size override. Overrides the size from type. |
| `color` | `'primary' \| 'secondary' \| 'disabled' \| 'placeholder' \| 'accent' \| 'inherit'` |  | `'secondary'` | Text color. |
| `weight` | `'normal' \| 'medium' \| 'semibold' \| 'bold'` |  | `` | Font weight override. |

**关键词**：`date`、`time`、`datetime`、`relative`、`ago`、`clock`、`format`、`duration`、`relativetime`

## Vue 用法

# Timestamp（时间戳展示）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Timestamp/) `Timestamp.tsx`（602）+ `formatInstant.ts`（253）+ `formatRelativeTime.ts`（96）+ `tooltipEntries.ts`（255）+ `TimestampHoverCard.tsx`（353）
> 一致性报告：[docs/parity/Timestamp.md](../../../../../docs/parity/Timestamp.md)

以 `Text` 包裹的语义 `<time datetime="ISO 8601">` 展示相对/绝对时间；服务端与首帧按官方规则渲染 UTC 全量 `date_time`（hydration 稳定），客户端挂载后切到真实形态。`hasTooltip`（默认开）在客户端把可复制的多时区悬停卡片挂到既有 `<time>` 上（不改 DOM）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Timestamp.vue` | SFC：格式解析、SSR 时钟占位、aria-label/tabindex/aria-controls、live 刷新、Text 包裹、卡片接线 |
| `TimestampHoverCard.vue` | 悬停卡片外壳：`useHoverCard()` 低层 API 把卡片锚到既有 `<time>`，上报打开卡片 id |
| `TimestampHoverCardContent.vue` | 卡片内容：语义 `<dl>` 网格（label / value / action 列）+ 行内复制按钮 |
| `Timestamp.types.ts` | `TimestampProps/Format/TooltipEntry/TooltipFormat/TooltipLine` |
| `Timestamp.format.ts` | `formatInstant`/`formatZoneName`/`formatRelativeTime`/`resolveTimezoneID`/`getWallClock`/`formatTooltipLines`（官方四文件逐行复刻） |
| `Timestamp.fixtures.ts` | parity:dom 输入（27 条，SSR 关闭态） |
| `Timestamp.test.ts` | SSR 全格式 + 客户端相对时间 + aria + live + 悬停卡片 + `formatTooltipLines` |
| `index.ts` | 导出组件与类型 |

## API 映射

| 官方 | Vue | 说明 |
| --- | --- | --- |
| `value: string \| number` | 同名 | Unix 秒/毫秒、ISO 字符串 |
| `format?: TimestampFormat` | 同名，默认 `auto` | 12 种格式 |
| `timezoneID?` | 同名 | 绝对格式时区；未知标识回退宿主时区。`tooltipEntries` 的行继承它 |
| `autoThreshold?` | 同名，默认 604800s | auto 切绝对 |
| `hasTooltip?` | 同名，默认 true | 相对格式 / 配置了 `tooltipEntries` 时给 `<time>` tab 停止位并挂悬停卡片 |
| `tooltipEntries?` | 同名 | 逐行配置卡片内容（时区 / 格式 / label / 可复制）；空数组视同未配置 |
| `isTimezoneShown/isLive/type/size/color/weight` | 同名同默认 | |
| `data-testid?` | 同名 | **注意**：Vue 类型 props 的 kebab key 运行期驼峰化（`dataTestid`），组件内两种都读 |
| `xstyle/className/style` | 同名（作用于 Text 包裹层） | |
| `ref` | `el` | 转发到 `<time>` |
| 其余 attrs | `<time>` | 官方 `{...rest}` |

## 悬停卡片

官方 `TimestampHoverCard` 的内容与行为已移植（不再是 TEMP-PENDING）：

- **默认卡片**：未配置 `tooltipEntries` 时是一行「宿主时区完整绝对时间」（`full` 格式，带缩写），可复制。
- **配置卡片**：`formatTooltipLines` 逐行格式化 `tooltipEntries`：
  - 每行可指定 `timezoneID`（省略 = 跟随 Timestamp 的 `timezoneID`，否则宿主时区；`'local'` = 永远宿主时区）、`format`（`InstantFormat`，默认 `full`）、`label`、`isCopyable`；
  - `full` 永远带时区名；`system_*` `unix_seconds` 永不带；`date_time`/`time` 在多时区行或显式命名时区时带（`shouldShowZoneName`）；
  - 未知时区回退宿主时区并对同一标识只警告一次。
- **布局**：语义 `<dl>` 网格。有 label 行才保留 label 列；有可复制行才保留尾部动作列（`subgrid` 让按钮跨行对齐）。无 label 的行用 `zoneName` 长名称（`VisuallyHidden`）作 `<dt>`。
- **复制**：复用 `useClipboardCopy` + `IconButton` + `ComponentIcon(slot="timestamp-copy")`，图标 copy → check（失败 close），1.5s 回退，成功/失败走 polite/assertive 播报；按钮 `label` 带完整值。
- **触发器语义**：hover 300ms 打开、离开 200ms 关闭；键盘聚焦 `<time>` 立即打开（`focusTrigger='always'`）；指针进入卡片表面保持打开；Escape / 外部按下经 Layer 关闭栈关闭。打开期间 `<time>` 用 `aria-controls` 指向卡片 id（role-less `<time>` 不支持 `aria-haspopup`/`aria-expanded`，与官方一致）；调用方自己的 `aria-controls` 在前。
- **接线方式**：`TimestampHoverCard.vue` 通过 [HoverCard 的低层 API](../HoverCard/README.md)（`useHoverCard()` 的 `positionRef`/`interactionRef`/`renderHoverCard`）把卡片挂到 Timestamp 已渲染的 `<time>` 上，不包 wrapper、不改触发器的 DOM。

## 示例

```vue
<Timestamp :value="savedAt" />
<Timestamp :value="savedAt" format="date_long" timezoneID="UTC" />
<Timestamp :value="savedAt" format="relative" is-live />
<Timestamp :value="savedAt" format="date_time" is-timezone-shown />

<!-- 多时区 + 可复制行 -->
<Timestamp
  :value="savedAt"
  format="date_time"
  timezoneID="UTC"
  :tooltip-entries="[
    {label: 'Your time'},
    {timezoneID: 'UTC', label: 'UTC'},
    {timezoneID: 'UTC', format: 'system_date_time', label: 'ISO', isCopyable: true},
  ]" />
```

## 已登记偏差

- 卡片不做官方 `React.lazy` + `Suspense` 的代码分割：`TimestampHoverCard` 静态导入，由客户端 `onMounted` 后才渲染。SSR 关闭态 DOM 与官方一致（官方 SSR 的 fallback 为 `null`）。
- 卡片内容的历法固定走 `gregory`（与本组件既有差异一致：官方经 `useCalendarSystem` 传 calendar；Vue 版显示文本同样未接线非 gregory）。
- Escape 关闭后不把焦点还给 `<time>`（沿用 HoverCard 的已登记裁剪）。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Timestamp
node scripts/parity/parity-dom.mjs Timestamp
node scripts/parity/parity-css.mjs Timestamp
```

## 一致性

# Timestamp 一致性报告

- 官方来源：`src/Timestamp/Timestamp.tsx`（602 行）+ `formatInstant.ts`（253）+ `formatRelativeTime.ts`（96）+ `tooltipEntries.ts`（255）+ `TimestampHoverCard.tsx`（353）+ `Timestamp.doc.mjs`
- Vue 实现：`packages/core/src/components/Timestamp/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅（12 格式、auto 阈值、相对/绝对/auto、live、悬停卡片含多时区行与复制均已移植）
- 覆盖：fixtures 27 条（SSR 关闭态）：全部 12 种 `format`、auto 阈值、timezoneID、isTimezoneShown、tooltipEntries、isLive、type/size/color/weight、data-testid、invalid value（不渲染 DOM）
- 单测 35 例：SSR 全格式 + 客户端时钟/aria + 悬停卡片（默认行/多时区行/焦点打开/aria-controls/复制按钮/打开中内容随 props 更新）+ `formatTooltipLines`（zoneName/shouldShowZoneName/zoneKey 语义）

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
| 2 | 卡片历法 | 官方经 `useCalendarSystem()` 把 calendar 传进格式化；Vue 版卡片的 `formatTooltipLines` 固定 `'gregory'`（与本组件显示文本的既有差异一致） | 非 gregory 历法 Provider 下，卡片日期按 gregory 渲染 |
| 3 | Escape 关闭后的焦点 | 沿用 HoverCard 的已登记裁剪：Escape 后不把焦点还给 `<time>` | 键盘用户需重新 Tab 到时间 |
| 4 | 复制按钮 tooltip | 官方 `IconButton` 的 tooltip 由 Button 的 Tooltip 子系统渲染（关闭态惰性哨兵）；Vue 版复用已移植的 Button tooltip 接线 | 无（SSR 卡片不输出，交互态 DOM 由 Button 单测覆盖） |

已消除的旧偏差：卡片接线（此前 TEMP-PENDING：缺 `useHoverCard` 低层 API +
`formatTooltipLines`）、`aria-controls` 连线（卡片存在后按官方
`labelledTriggerAttributes` 语义只在打开时输出）。

## 未覆盖 / 后续

- `formatCalendarInstant` 非 gregory 历法仍直接交给 `Intl`（官方优先 Temporal，无 Temporal 时回退 Intl；默认 gregory 路径逐字节一致）。
- `useFieldStatusAnnouncement` / live region 未使用（显示型组件）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。