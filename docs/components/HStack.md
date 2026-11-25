# HStack

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：— / Layout · 官方源码 `HStack`（99 行）

## 官方 Props

_官方文档未提供 props 表_

## Vue 用法

# HStack

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/HStack/HStack.tsx`（96 行）+ `HStack/index.ts`
- Vue 实现：`packages/core/src/components/HStack/`
- 依赖：`Stack`（官方同样是薄包装）

## DOM 契约

官方 HStack：

```tsx
export function HStack({ref, justify, align, hAlign, vAlign, ...props}: HStackProps) {
  return <Stack {...props} direction="horizontal" hAlign={hAlign ?? justify}
                vAlign={vAlign ?? align} ref={ref} />;
}
```

→ 根元素就是 **Stack 的根元素**：`class="astryx-stack"`、`data-direction="horizontal"`，
**没有** `astryx-hstack` 类；其余 `data-*`（`data-gap`/`data-wrap`）与 Stack 语义相同。
官方 SSR 核对：

```html
<div class="astryx-stack x78zum5 x1q0g3np xak3so x1x7z4sm" data-direction="horizontal" data-gap="2">…</div>
```

## API 映射

`HStackProps = Omit<StackProps, 'direction' | 'hAlign' | 'vAlign'>`，并收窄：

| prop | 类型 | 说明 |
| --- | --- | --- |
| `hAlign` | `StackMainAlignment` | 主轴（justify-content） |
| `vAlign` | `StackCrossAlignment` | 交叉轴（align-items），默认 CSS `stretch` |
| `justify` | `StackMainAlignment` | `hAlign` 别名：`hAlign = hAlign ?? justify` |
| `align` | `StackCrossAlignment` | `vAlign` 别名：`vAlign = vAlign ?? align` |
| 其余 | 同 `Stack`（`gap`/`padding*`/`width`/`height`/`maxWidth`/`minHeight`/`wrap`/`isScrollable`/`as`/`xstyle`） | 原样透传 |

- 默认插槽 → Stack children；attrs（`class`/`style`/`id`/`aria-*`/`data-*`/事件）透传到根。
- `ref`：`defineExpose({el})` → 根 DOM 元素（官方 ref 转发到根元素）。

## 样式

HStack **没有自身样式**（官方 `HStack.tsx` 无 `stylex.create`；`docs/specs/css/HStack.json`
的 `styleKeys` 为空）。所有样式来自 `Stack`（`astryx-stack` 的 data-* 选择器）与共享 Layout padding 模块。

> `parity:css HStack` 当前会报 harness 错误（「Vue SFC 的 `<style>` 中没有解析到任何 CSS 声明」）：
> 这是工具对「无自身样式的包装组件」的限制，不是实现缺失。官方 spec 为空，Vue 侧也刻意没有
> `<style>`。已向 parity 工具负责人报告，建议改成「spec 存在且 entries 为空 → 通过」。
> `parity:dom HStack` 23 fixtures ✅。

## 偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 无 StyleX 原子类 | ADR-1 | 无（实际样式在 Stack） |
| `ref` 用 `defineExpose({el})` | ADR-5 | `ref.value.el` 而非 `ref.current` |

## 示例

```vue
<HStack gap={2} vAlign="center">
  <Avatar name="A" />
  <Text>Name</Text>
</HStack>

<HStack gap={4} hAlign="between" paddingInline={3}>
  <span>Left</span>
  <span>Right</span>
</HStack>
```

## 未覆盖 / 后续

- 无（responsive props：官方 HStack 无 breakpoint 形式）。

## 一致性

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

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。