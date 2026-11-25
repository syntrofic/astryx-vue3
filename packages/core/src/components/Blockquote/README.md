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
