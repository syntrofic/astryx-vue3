# Table Footer

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Table & List / Table · 官方源码 `Table`（16761 行）

<tfoot> wrapper for children mode. Holds summary or total rows beneath the body. A row must sit inside a section: <table> cannot contain a <tr> directly, because the HTML parser inserts an implied <tbody> when it parses server-rendered markup and React does not when it renders on the client, so the two trees mismatch on hydration. Children mode only: the data-driven data={...} path renders a header and a body, never a footer.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` | ✅ | `` | The <tfoot> rows. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization. Must be a stylex.create() value: not an inline style object like style={{}}. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# TableFooter 一致性报告

- 官方来源：`packages/core/src/Table/TableFooter.tsx`（38 行）
- Vue 实现：`packages/core/src/components/Table/TableFooter.vue`（与 Table 同目录，parity-dom 按 `TableFooter.fixtures.ts` 发现）
- 结论：DOM ✅ / 样式 ✅（无自有 StyleX 声明，n/a）/ 行为 ✅
- 覆盖：fixtures 见 `TableFooter.fixtures.ts`（parity-dom 全绿）

## DOM / 属性对照

- `<tfoot class="astryx-table-footer">` + 默认插槽；attrs / xstyle 合并与官方一致。
- 无自有 StyleX 声明（官方纯包装）→ `parity:css` n/a。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node scripts/parity/parity-dom.mjs TableFooter   # ✅
node_modules/.bin/vitest run packages/core/src/components/Table/TableFooter.test.ts   # ✅
```

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。