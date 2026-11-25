# TableRow 一致性报告

- 官方来源：`packages/core/src/Table/TableRow.tsx`（253 行）
- Vue 实现：`packages/core/src/components/Table/TableRow.vue`（与 Table 同目录，parity-dom 按 `TableRow.fixtures.ts` 发现）
- 结论：DOM ✅ / 样式 ✅（无自有 StyleX 声明，n/a）/ 行为 ✅
- 覆盖：fixtures 见 `TableRow.fixtures.ts`（parity-dom 全绿）

## DOM / 属性对照

- `<tr class="astryx-table-row">` + 默认插槽；无 Table 上下文时不输出任何 `data-*`。
- 在 Table 内：`data-parity="odd|even"` 仅当「body 行且位置已知」（data 模式）；
  `data-striped="striped"` 当 `isStriped && !isHeaderRow`。
- `isHeaderRow` prop：表头行跳过条带 / hover（官方语义）。
- 样式（条带 / hover / 分隔线）由 Table 的后代规则提供；无自有 StyleX 声明（n/a）。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node scripts/parity/parity-dom.mjs TableRow   # ✅
node_modules/.bin/vitest run packages/core/src/components/Table/TableRow.test.ts   # ✅
```
