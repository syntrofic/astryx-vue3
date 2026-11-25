# HStack 一致性报告

- 官方来源：`packages/core/src/HStack/HStack.tsx`（96 行）+ `src/HStack/index.ts`
- Vue 实现：`packages/core/src/components/HStack/`
- 结论：**DOM ✅ / 样式 ✅（无自有样式，n/a）/ 行为 ✅**
- 覆盖：`HStack.fixtures.ts` 23 条；variants：hAlign 6 值、vAlign 4 值、justify/align 别名、hAlign 优先于 justify、gap、wrap、padding、isScrollable、尺寸、as
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs HStack` → fixtures 23/23 ✅
  - `node scripts/parity/parity-css.mjs HStack` → ✅ 无自有样式（n/a）（官方 `HStack.tsx` 无 `stylex.create`，Vue 侧同样无 `<style>`）
  - `node_modules/.bin/vitest run packages/core/src/components/HStack/HStack.test.ts` → 9/9 ✅

## DOM 一致性

```html
<div class="astryx-stack …" data-direction="horizontal" data-gap="2">…</div>
```

官方 HStack 就是 `<Stack direction="horizontal" … />`，因此：

- 根元素 = Stack 根元素：`class="astryx-stack"`、`data-direction="horizontal"` ✅
- **没有** `astryx-hstack` 稳定类（官方也没有）✅
- 别名解析逐行照抄：`hAlign = hAlign ?? justify`、`vAlign = vAlign ?? align` ✅
- attrs（class/style/id/aria/data/事件）经 Vue 组件 fallthrough 到 Stack 根 ✅

## 样式

无自有样式（n/a）。实际声明来自 `Stack` 与共享 Layout padding 模块（`components/Layout/layout.css`）。

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 无 StyleX 原子类（样式在 Stack） | ADR-1 | 无 |
| `ref` 为 `defineExpose({el})` | ADR-5 | `ref.value.el` |

## 未覆盖 / 后续

- 无。
