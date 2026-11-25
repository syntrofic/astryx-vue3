# Stack 一致性报告

- 官方来源：`packages/core/src/Stack/Stack.tsx`（338 行）+ `src/Stack/stack.stylex.ts`（240 行）+ `src/Stack/Stack.doc.mjs`
- Vue 实现：`packages/core/src/components/Stack/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**
- 覆盖：`Stack.fixtures.ts` 25 条，`StackItem.fixtures.ts` 11 条；variants 覆盖：direction（horizontal/vertical）、gap 11 档中的代表值（0/0.5/2/10）、hAlign/vAlign（horizontal 与 vertical 两组映射）、justify/align 别名、wrap 3 值、padding 四边解析与边覆盖、isScrollable、尺寸数字/字符串、as（section/ul）
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs Stack StackItem` → fixtures ✅ 36 / ❌ 0，组件 2/2 通过
  - `node scripts/parity/parity-css.mjs Stack` → keys 36 · ✅ 36 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅
  - `node_modules/.bin/vitest run packages/core/src/components/Stack/Stack.test.ts` → 16/16 ✅
  - `node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json` → 本组件文件无错误

## DOM 一致性

官方 SSR 与 Vue SSR 逐字符核对（哈希类忽略）：

```html
<div class="astryx-stack …" data-direction="vertical">…</div>
<div class="astryx-stack …" data-direction="horizontal" data-gap="2" data-wrap="wrap"
     style="width:300px;height:50%">…</div>
```

- 稳定类 `astryx-stack` ✅；`data-direction` 总是输出（默认 `vertical`）✅；`data-gap`/`data-wrap` 仅传入时输出 ✅
- 尺寸走**内联样式**（官方 `sizingStyle`，数字 → px）且覆盖调用方 `style` 同值 ✅
- 调用方 attrs（`id`/`role`/`aria-*`/`data-*`/事件）透传；调用方 `data-*` 可覆盖 themeProps 反射（官方 `...props` 最后展开）✅
- 官方不反射的视觉 props（对齐/isScrollable/padding）用内部类，未额外输出 `data-*` ✅

## 样式映射（spacing step → token，逐项核对官方 `stack.stylex.ts`）

| spacing step | 令牌 | 类/选择器 |
| --- | --- | --- |
| 0 | `var(--spacing-0)` | `[data-gap='0']` / `.astryx-layout__padding-*-0` |
| 0.5 | `var(--spacing-0-5)` | `[data-gap='0.5']` / `*-0-5` |
| 1 | `var(--spacing-1)` | `[data-gap='1']` / `*-1` |
| 1.5 | `var(--spacing-1-5)` | `[data-gap='1.5']` / `*-1-5` |
| 2 | `var(--spacing-2)` | `[data-gap='2']` / `*-2` |
| 3 | `var(--spacing-3)` | `[data-gap='3']` / `*-3` |
| 4 | `var(--spacing-4)` | `[data-gap='4']` / `*-4` |
| 5 | `var(--spacing-5)` | `[data-gap='5']` / `*-5` |
| 6 | `var(--spacing-6)` | `[data-gap='6']` / `*-6` |
| 8 | `var(--spacing-8)` | `[data-gap='8']` / `*-8` |
| 10 | `var(--spacing-10)` | `[data-gap='10']` / `*-10` |

其余：`display:flex`；direction → `flex-direction: row/column`；对齐 4+6 个原子声明；
`overflow:auto`；padding 来自共享模块 `components/Layout/layout.css`（四个 per-edge 集合）。

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 官方 StyleX 哈希原子类 → 内部类 `astryx-stack__*` / `astryx-layout__*` | ADR-1 | 仅实现细节；主题/data 契约与消费者覆写方式不变 |
| `xstyle` 接受普通 CSS 对象 | ADR-5 | 语义等价 |
| `ref` 为 `defineExpose({el})` | ADR-5 | `ref.value.el`（官方 `ref.current`） |

## 未覆盖 / 后续

- 无（responsive props 官方不存在；StackItem 见 `StackItem.md`）。
