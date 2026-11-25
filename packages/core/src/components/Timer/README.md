# Timer（已用时展示）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Timer/) `src/Timer/Timer.tsx`（274 行）+ `Timer.doc.mjs`
> 一致性报告：[docs/parity/Timer.md](../../../../../docs/parity/Timer.md)

在 `Text` 包裹的语义 `<time>` 中展示已用时长；运行期由时钟直接写 `textContent` 与 `dateTime`（官方「不因 tick 触发 React 渲染」语义的 Vue 等价物）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Timer.vue` | SFC：`Text` 包裹 `<time datetime="PT0S">`；挂载后 setTimeout 递归按精度刷新 |
| `Timer.types.ts` | `TimerProps` / `TimerFormat` / `BaseProps` |
| `Timer.format.ts` | 官方 `utils/timeFormat.ts` 的 `formatElapsedDuration` 逐行复刻 |
| `Timer.fixtures.ts` | parity:dom 输入（10 条） |
| `Timer.test.ts` | SSR + type 枚举 + 运行期文本/`datetime` 更新（fake timers） |
| `index.ts` | 导出组件与类型 |

## API 映射

| 官方 | Vue | 说明 |
| --- | --- | --- |
| `startTime?: number` | 同名 | 省略 = 从挂载起算 |
| `format?: 'elapsed'\|'clock'` | 同名，默认 `elapsed` | elapsed 超 1h 后按分钟刷新 |
| `type/size/color/weight` | 同名同默认（`supporting`/`secondary`） | 透传 `Text` |
| `xstyle/className/style` | 同名（作用于 Text 包裹层） | `xstyle` 接受 CSS 对象 |
| `ref` | 组件 `ref` → `el` | 转发到 `<time>` |
| 其余 attrs | 透传到 `<time>` | 官方 `{...rest}` |

- 稳定类：`.astryx-text .astryx-timer`（`themeProps('timer')`），无 data-*（官方未传 props）。
- 本地化：`useLocale()` 共享 i18n（2026-11-25 接线；无 Provider 时 `'en'`，与官方一致）。

## 示例

```vue
<Timer />
<Timer format="clock" />
<Timer :start-time="operationStartedAt" type="body" size="lg" color="primary" weight="semibold" />
```

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Timer
node scripts/parity/parity-dom.mjs Timer
node scripts/parity/parity-css.mjs Timer
```
