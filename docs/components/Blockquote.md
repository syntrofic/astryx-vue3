# Blockquote

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：Content / Blockquote · 官方源码 `Blockquote`（110 行）

A quotation block with a rule on its inline-start edge and secondary text color. Use to highlight quoted content, testimonials, or excerpts. The rule and padding are logical, so they move to the right edge in right-to-left locales.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` | ✅ | `` | Content of the blockquote. |
| `cite` | `ReactNode` |  | `` | Optional attribution for the quote. Rendered in a <cite> element after the quoted content. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`blockquote`、`quote`、`citation`、`pullquote`、`quotation`、`cite`、`excerpt`

## Vue 用法

# Blockquote（引用块）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Blockquote/)
> `src/Blockquote/Blockquote.tsx`（97 行）+ `Blockquote.doc.mjs` + `index.ts`。
> 一致性报告：[docs/parity/Blockquote.md](../../../../../docs/parity/Blockquote.md)。

语义 `<blockquote>`：行首（逻辑方向）规则线、次要文本色，可选 `<cite>` 出处。
**不包 `<footer>`**（`<blockquote>` 是 sectioning root，`<footer>` 会变成 contentinfo 地标）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Blockquote.vue` | SFC：`<blockquote>` + 条件 `<cite>` |
| `Blockquote.types.ts` | `BlockquoteProps` |
| `Blockquote.fixtures.ts` | 4 条 fixtures（默认 / 有 cite / 空 cite / 数字 cite） |
| `Blockquote.test.ts` | 5 用例：结构 / cite 顺序 / 空值 / `#cite` 插槽 / 数字 |
| `index.ts` | 导出组件与类型 |

## API 映射

| 官方 | Vue 版 | 说明 |
| --- | --- | --- |
| `children: ReactNode` | **默认插槽** | 引用内容 |
| `cite?: ReactNode` | `cite?: string \| number \| null` + **`#cite` 具名插槽** | 官方 `isRenderable(cite)` 排除 `null/undefined/boolean/''`；富内容用插槽（Vue 无「任意 ReactNode prop」惯用等价物，已在 parity 文档登记） |
| `xstyle` / `className` / `style` / `data-*` / 原生事件 | attrs / props | 根既有 class 合并 |

## DOM 契约

```html
<blockquote class="astryx-blockquote">
  Design is how it works.
  <cite class="astryx-blockquote__cite">Steve Jobs</cite>
</blockquote>
```

- 稳定类 `.astryx-blockquote`（官方 `themeProps('blockquote')` 无 data-*）；
- `<cite>` 直接位于 `<blockquote>` 内、位于引用内容之后；内部类 `astryx-blockquote__cite`。

## 偏差

1. `cite: ReactNode` → `string | number` prop + `#cite` 插槽（Vue 惯用等价物）。
2. RDFa/`cite` 属性（HTML 的 `cite` 属性名与 prop 同名）不声明；如需传 HTML 属性可经 attrs。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Blockquote/Blockquote.test.ts   # 5 passed
node scripts/parity/parity-dom.mjs Blockquote   # ✅ 4/4
node scripts/parity/parity-css.mjs Blockquote   # keys 2 · ✅ 2
```

## 一致性

# Blockquote 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的 `packages/core/src/Blockquote/Blockquote.tsx`（97 行）、
  `Blockquote.doc.mjs`、`index.ts`。
- Vue 实现：`packages/core/src/components/Blockquote/`
  （`Blockquote.vue` / `Blockquote.types.ts` / `Blockquote.fixtures.ts` / `Blockquote.test.ts` /
  `index.ts` / `README.md`）。
- **结论：DOM ✅ / 样式 ✅ / 行为 ✅（`cite` prop 的 Vue 形态为已登记偏差）**

## 覆盖

- fixtures **4** 条：默认（无 cite）、有 cite、空字符串 cite（不渲染）、数字 cite。
- 组件单测 **5** 例：SSR 结构、cite 位于引用内容之后、空 cite 不渲染、`#cite` 插槽富内容、数字 cite。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs Blockquote
#   Blockquote（4 fixtures）→ fixtures ✅ 4 / ❌ 0

node scripts/parity/parity-css.mjs Blockquote
#   keys 2 · ✅ 2 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/Blockquote/Blockquote.test.ts
#   5 passed
```

L3 style key：`root`（10 声明）、`cite`（5 声明）全 ✅。

## DOM 契约

```html
<blockquote class="astryx-blockquote">
  Design is how it works.
  <cite class="astryx-blockquote__cite">Steve Jobs</cite>
</blockquote>
```

- 稳定类 `.astryx-blockquote`（官方 `themeProps('blockquote')` 无 data-* 反射）；
- `<cite>` 直接位于 `<blockquote>` 内、引用内容之后；**绝不包 `<footer>`**
  （`<blockquote>` 是 sectioning root，footer 会变成 contentinfo 地标——官方注释同义）。

## 已登记偏差

1. **`cite: ReactNode` → `cite?: string | number` prop + `#cite` 具名插槽**：Vue 没有「任意 ReactNode
   prop」的惯用等价物；文本/数字走 prop，元素/VNode 内容走插槽。官方 `isRenderable(cite)` 的
   空值规则（`null/undefined/boolean/''` 不渲染）在 Vue 用 `cite != null && cite !== '' || $slots.cite` 表达。
2. **HTML 的 `cite` 属性名冲突**：官方 `cite` prop 是内容槽而非 HTML `cite` URL 属性；Vue 版同样不复用
   HTML 属性（如需可经 attrs 传 `cite`，会与 prop 冲突，故不支持）。
3. 无 `displayName` 静态属性：Vue 组件名 `AstryxBlockquote`。

## 未覆盖

- 无。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。