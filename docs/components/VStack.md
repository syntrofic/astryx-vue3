# VStack

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：— / Layout · 官方源码 `VStack`（98 行）

## 官方 Props

_官方文档未提供 props 表_

## Vue 用法

# VStack

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/VStack/VStack.tsx`（96 行）+ `VStack/index.ts`
- Vue 实现：`packages/core/src/components/VStack/`
- 依赖：`Stack`（官方同样是薄包装）

## DOM 契约

官方 VStack：

```tsx
export function VStack({ref, justify, align, hAlign, vAlign, ...props}: VStackProps) {
  return <Stack {...props} direction="vertical" hAlign={hAlign ?? align}
                vAlign={vAlign ?? justify} ref={ref} />;
}
```

→ 根元素就是 **Stack 的根元素**：`class="astryx-stack"`、`data-direction="vertical"`，
**没有** `astryx-vstack` 类。官方 SSR 核对：

```html
<div class="astryx-stack x78zum5 xdt5ytf xak3so x1x7z4sm" data-direction="vertical" data-gap="2">…</div>
```

## API 映射

`VStackProps = Omit<StackProps, 'direction' | 'hAlign' | 'vAlign'>`，并收窄：

| prop | 类型 | 说明 |
| --- | --- | --- |
| `hAlign` | `StackCrossAlignment` | 交叉轴（align-items），默认 CSS `stretch` |
| `vAlign` | `StackMainAlignment` | 主轴（justify-content） |
| `justify` | `StackMainAlignment` | `vAlign` 别名：`vAlign = vAlign ?? justify` |
| `align` | `StackCrossAlignment` | `hAlign` 别名：`hAlign = hAlign ?? align` |
| 其余 | 同 `Stack` | 原样透传 |

- 默认插槽 → Stack children；attrs 透传；`ref` → `defineExpose({el})`（根 DOM 元素）。

## 样式

VStack **没有自身样式**（官方 `VStack.tsx` 无 `stylex.create`；`docs/specs/css/VStack.json`
的 `styleKeys` 为空）。所有样式来自 `Stack` 与共享 Layout padding 模块。

> `parity:css VStack` 与 HStack 同样的工具限制（空 `<style>` 抛 harness 错误），已报告；
> `parity:dom VStack` 23 fixtures ✅。

## 偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 无 StyleX 原子类 | ADR-1 | 无（实际样式在 Stack） |
| `ref` 用 `defineExpose({el})` | ADR-5 | `ref.value.el` 而非 `ref.current` |

## 示例

```vue
<VStack gap={2}>
  <Card>Item 1</Card>
  <Card>Item 2</Card>
</VStack>

<VStack gap={4} vAlign="between" minHeight="50vh">
  <span>Top</span>
  <span>Bottom</span>
</VStack>
```

## 未覆盖 / 后续

- 无（responsive props：官方 VStack 无 breakpoint 形式）。

## 一致性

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

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。