# Timestamp（时间戳展示）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Timestamp/) `Timestamp.tsx`（602）+ `formatInstant.ts`（253）+ `formatRelativeTime.ts`（96）+ `tooltipEntries.ts`（255）+ `TimestampHoverCard.tsx`（353）
> 一致性报告：[docs/parity/Timestamp.md](../../../../../docs/parity/Timestamp.md)

以 `Text` 包裹的语义 `<time datetime="ISO 8601">` 展示相对/绝对时间；服务端与首帧按官方规则渲染 UTC 全量 `date_time`（hydration 稳定），客户端挂载后切到真实形态。`hasTooltip`（默认开）在客户端把可复制的多时区悬停卡片挂到既有 `<time>` 上（不改 DOM）。

历法与官方一致走 `InternationalizationProvider` 的 `calendar`：可见的 `date*`/`date_time`、相对格式 aria-label 的完整日期、默认/配置的 hover 卡片行中所有 date-bearing 输出都使用该历法；`time`、相对短语、`system_*` 与 `unix_seconds` 按官方保持原行为。相对/auto 的 SSR 占位仍固定为 Gregorian + UTC。

传入安全的 `href` 可将时间放进链接，支持 `as`、`target` 和 `rel`。链接承担键盘焦点和悬停卡片触发，`_blank` 自动合入 `noopener noreferrer`。目标无效时保留非链接时间。Vue 模板 ref 的 `el` 仍指向 `time`。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Timestamp.vue` | SFC：格式解析、SSR 时钟占位、aria-label/tabindex/aria-controls、live 刷新、Text 包裹、卡片接线 |
| `TimestampHoverCard.vue` | 悬停卡片外壳：`useHoverCard()` 低层 API 把卡片锚到既有 `<time>`，上报打开卡片 id |
| `TimestampHoverCardContent.vue` | 卡片内容：语义 `<dl>` 网格（label / value / action 列）+ 行内复制按钮 |
| `Timestamp.types.ts` | `TimestampProps/Format/TooltipEntry/TooltipFormat/TooltipLine` |
| `Timestamp.format.ts` | `formatInstant`/`formatZoneName`/`formatRelativeTime`/`resolveTimezoneID`/`getWallClock`/`formatTooltipLines`（官方四文件逐行复刻；历法格式化委托共享 `i18n/calendarSystem`） |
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
- Escape 关闭后不把焦点还给 `<time>`（沿用 HoverCard 的已登记裁剪）。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Timestamp
node scripts/parity/parity-dom.mjs Timestamp
node scripts/parity/parity-css.mjs Timestamp
```
