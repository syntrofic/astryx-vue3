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
