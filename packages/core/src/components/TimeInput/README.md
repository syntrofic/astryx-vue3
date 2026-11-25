# TimeInput（时间输入）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/TimeInput/) `TimeInput.tsx`（1085 行）+ `useTypedTime.ts` + `TouchTimeField.tsx` + `TimeWheels.tsx` + `utils/timeParser.ts`/`timeFormat.ts`
> 一致性报告：[docs/parity/TimeInput.md](../../../../../docs/parity/TimeInput.md)

支持文本输入、底部轮盘与浏览器原生时间控件。文本输入按当前 locale 显示与解析，方向键按 `increment` 步进。

| 策略 | 表面 |
| --- | --- |
| `text-input` / `popover` | 文本输入 |
| `bottom-sheet` / `adaptive-bottom-sheet` | 固定轮盘 / 粗指针轮盘、细指针文本 |
| `native` | 浏览器的分钟级时间控件 |
| `adaptive-native`（默认） | 粗指针使用原生控件；有秒或修改步进时使用文本。细指针使用文本 |

`presentation` 优先于已废弃的 `nativePicker`。`nativePicker="never"` 使用文本，
`"touch"` 使用默认策略，`"always"` 在分钟级、单分钟步进时使用原生控件。

## 文件

| 文件 | 内容 |
| --- | --- |
| `TimeInput.vue` | 表面路由与 Field 外壳，文本输入、轮盘触发器和原生字段 |
| `TouchTimeField.vue` / `TimeWheels.vue` | 轮盘操作即时提交，Save 关闭底部弹层 |
| `TimeInput.types.ts` | `TimeInputProps` + `TimeInputEntryError` + 表面枚举 |
| `composables/useTypedTime.ts`、`utils/timeFormat.ts` 和 `utils/timeParser.ts` | TimeInput 与 DateTimeInput 共用的草稿、拒绝、时间解析及本地化格式化 |
| `TimeInputSurface.vue` / `TimeInputClearButton.vue` | Field 表面和清除按钮，输入外壳使用共享点击委托 |
| `TimeInput.fixtures.ts` | parity:dom 输入（23 条） |
| `TimeInput.test.ts` | SSR + 12h/24h 显示 + 步进 + 提交/拒绝 + clear |
| `index.ts` | 导出组件与类型 |

## 受控 / 非受控

`value`（ISO `HH:MM` / `HH:MM:SS`）提供即受控；`defaultValue` 非受控；`update:value` 载荷 ISO 字符串/undefined（清除）。

## DOM 契约

- `.astryx-time-input` + `data-size`/`data-status`/`data-disabled`；
- 时钟图标（`Icon icon="clock" size="sm" color="secondary"`）+ `<input type="text">`；
- 拒绝消息由 Field 状态或本地 alert 播报。方向键步进会读出当前 locale 的时间；
- blur 保留被拒草稿时，`name` 转移到隐藏 input 以保证表单值仍是已提交时间。

## 已登记偏差

- 同一文本拒绝只报告一次，编辑为有效时间或清空后可再次报告。FormLayout 可为字段指定默认显示时机。
- 原生控件的实际选择界面由浏览器和操作系统提供；新增表面仅核对源码。
- `statusVariant='tooltip'` 状态浮层与 `disabledMessage` tooltip 已接线（w16，可聚焦状态按钮 + Tooltip sibling）；
  TimeInput 的状态按钮沿用 UA 默认外观（未新增本地选择器规则：新增选择器会触发 parity-css 提取器异常，该分支不进入 parity fixtures），其余四组件使用与官方 `styles.statusButton` 等价的最小样式。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/TimeInput
node scripts/parity/parity-css.mjs TimeInput
node scripts/parity/parity-dom.mjs TimeInput
```
