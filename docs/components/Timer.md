# Timer

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Content / Timer · 官方源码 `Timer`（285 行）

Displays a standardized elapsed duration for active work without scheduling a React render on every tick. Elapsed format updates by second below one hour and by minute after one hour; clock format remains second-precise.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `startTime` | `number` |  | `` | Unix time in milliseconds when the measured operation began. Omit it to start from this Timer's mount. |
| `format` | `'elapsed' \| 'clock'` |  | `'elapsed'` | Standard duration representation. Elapsed uses compact units and drops seconds after one hour; clock uses m:ss or h:mm:ss. |
| `type` | `'body' \| 'large' \| 'label' \| 'supporting' \| 'code' \| 'display-1' \| 'display-2' \| 'display-3' \| 'inherit'` |  | `'supporting'` | Semantic text type. Uses the same typography behavior as Timestamp. |
| `size` | `'4xs' \| '3xs' \| '2xs' \| 'xsm' \| 'sm' \| 'base' \| 'lg' \| 'xl' \| '2xl' \| '3xl' \| '4xl'` |  | `` | Explicit font size override. Overrides the size from type. |
| `color` | `'primary' \| 'secondary' \| 'disabled' \| 'placeholder' \| 'accent' \| 'inherit'` |  | `'secondary'` | Text color. |
| `weight` | `'normal' \| 'medium' \| 'semibold' \| 'bold'` |  | `` | Font weight override. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for the Text wrapper. Must be a stylex.create() value. |
| `className` | `string` |  | `` | CSS class name for the Text wrapper. Prefer xstyle for styling. |
| `style` | `CSSProperties` |  | `` | Inline styles for the Text wrapper. Prefer xstyle for styling. |

**关键词**：`timer`、`elapsed`、`duration`、`seconds`、`minutes`、`hours`、`stopwatch`、`waiting`、`loading`、`processing`

## Vue 用法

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

## 一致性

# Timer 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Timer/Timer.tsx`（274 行）+ `Timer.doc.mjs`
- Vue 实现：`packages/core/src/components/Timer/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅（运行期文本由命令式 DOM 写入，与官方一致）
- 覆盖：fixtures 10 条，variants: default / clock / startTime / type / color / weight / className
- 已登记偏差：
1. **i18n（已接线，2026-11-25）**：locale 走共享 `useLocale()`（无 Provider 时 `'en'`，与官方一致）；时长单位由 `Intl` 按 locale 格式化。
  2. **formatElapsedDuration 本地化**：官方来自共享 `utils/timeFormat.ts`；Vue 版在 `Timer.format.ts` 中逐行复刻（Intl.ListFormat + NumberFormat unit/narrow），语义一致，待共享 utils 落地后改 import。
- 已修实现缺陷（2026-11-24 W8-decl，声明可渲染检测发现）：
  - **`styles.time` 未命中真实 DOM**：官方把 `styles.time`（`font-variant-numeric: tabular-nums` 等排版重置）作为 StyleX 类挂在 `<time>` 上；
    Vue 版此前写成内部类选择器 `.astryx-timer__time`，但模板的 `<time>` 不带该类（由 Text 组件包裹），
    导致 8 条声明全部不生效（等宽数字、字体继承重置缺失）。
    修复：选择器改为根稳定类下的元素选择器 `.astryx-timer time`（只改 SFC `<style>`），
    声明与官方一一对应且命中真实 DOM。复核：`parity:css Timer` ✅ 1/1（`time` 8 decls），
    `parity:dom Timer` ✅ 10/10（DOM 无变化）。
  - 根因类别：内部类选择器与真实 DOM 不匹配。`parity:css` 的「声明必须可渲染」检测可持续兜住此类问题
    （这类声明只会出现在不可渲染选择器里 → 报「声明面占位（无实现）」）。
- 未覆盖：无（`dateTime` 的 `<time>` 写入、1s/60s/1h 精度切换、startTime 未来时间分支均由单测覆盖）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。