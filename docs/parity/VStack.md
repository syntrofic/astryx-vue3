# VStack 一致性报告

- 官方来源：`packages/core/src/VStack/VStack.tsx`（96 行）+ `src/VStack/index.ts`
- Vue 实现：`packages/core/src/components/VStack/`
- 结论：**DOM ✅ / 样式 ✅（无自有样式，n/a）/ 行为 ✅**
- 覆盖：`VStack.fixtures.ts` 23 条；variants：hAlign 4 值、vAlign 6 值、justify/align 别名、vAlign 优先于 justify、gap、wrap、padding、isScrollable、尺寸、as
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs VStack` → fixtures 23/23 ✅
  - `node scripts/parity/parity-css.mjs VStack` → ✅ 无自有样式（n/a）
  - `node_modules/.bin/vitest run packages/core/src/components/VStack/VStack.test.ts` → 9/9 ✅

## DOM 一致性

```html
<div class="astryx-stack …" data-direction="vertical" data-gap="2">…</div>
```

- 根元素 = Stack 根元素：`class="astryx-stack"`、`data-direction="vertical"` ✅
- **没有** `astryx-vstack` 稳定类（官方也没有）✅
- 别名解析逐行照抄：`hAlign = hAlign ?? align`、`vAlign = vAlign ?? justify` ✅
- attrs 经组件 fallthrough 到 Stack 根 ✅

## 样式

无自有样式（n/a）。实际声明来自 `Stack` 与共享 Layout padding 模块。

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 无 StyleX 原子类（样式在 Stack） | ADR-1 | 无 |
| `ref` 为 `defineExpose({el})` | ADR-5 | `ref.value.el` |

## 未覆盖 / 后续

- 无。
