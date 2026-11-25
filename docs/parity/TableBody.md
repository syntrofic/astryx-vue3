# TableBody 一致性报告

- 官方来源：`packages/core/src/Table/TableBody.tsx`（47 行）
- Vue 实现：`packages/core/src/components/Table/TableBody.vue`（与 Table 同目录，parity-dom 按 `TableBody.fixtures.ts` 发现）
- 结论：DOM ✅ / 样式 ✅（无自有 StyleX 声明，n/a）/ 行为 ✅
- 覆盖：fixtures 见 `TableBody.fixtures.ts`（parity-dom 全绿）

## DOM / 属性对照

- `<tbody class="astryx-table-body">` + 默认插槽；`xstyle` / attrs 合并顺序与官方
  `mergeProps(themeProps('table-body'), stylex.props(xstyle), className, style)` 后再展开 `...rest` 一致。
- 向子树提供「不可计数 body 行」的行位置上下文（官方 `TableRowPlacementContext = BODY_ROW_UNCOUNTED`），
  因此 children 模式的行不输出 `data-parity`。
- 无自有 StyleX 声明（官方纯包装）→ `parity:css` n/a；无 Table 上下文时裸 `<tbody>`。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node scripts/parity/parity-dom.mjs TableBody   # ✅
node_modules/.bin/vitest run packages/core/src/components/Table/TableBody.test.ts   # ✅
```
