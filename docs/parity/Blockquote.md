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
