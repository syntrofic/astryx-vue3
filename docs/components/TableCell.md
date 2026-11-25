# Table Cell

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Table & List / Table · 官方源码 `Table`（16761 行）

<td> wrapper that reads TableContext to apply density padding, font size, and divider borders when used inside Table.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` |  | `` | Cell content. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# TableCell 一致性报告

- 官方来源：`packages/core/src/Table/TableCell.tsx`（286 行）
- Vue 实现：`packages/core/src/components/Table/TableCell.vue`（与 Table 同目录，parity-dom 按 `TableCell.fixtures.ts` 发现）
- 结论：DOM ✅ / 样式 ✅（无自有 StyleX 声明，n/a）/ 行为 ✅
- 覆盖：fixtures 见 `TableCell.fixtures.ts`（parity-dom 全绿）

## DOM / 属性对照

- `<td class="astryx-table-cell">` + 默认插槽；`scope` / `headers` / `colSpan` / `rowSpan` 透传为标准 HTML 属性。
- 无 Table 上下文：裸 `<td>`，**不**输出 `data-density`（官方两条渲染路径）。
- 在 Table 内：`data-density` 反射当前 density（官方 `themeProps('table-cell', {density})`）。
- 样式（密度/截断/分隔线/垂直对齐/容器边缘补偿）由 Table 的后代规则提供；无自有 StyleX 声明（n/a）。
- **TEMP-PENDING（G23）**：`contextMenuActions` 接受但不注入菜单包裹层（ContextMenu 已移植，Table context 聚合/注入未接线，W10-A09）；截断 tooltip 不接线（W10-A01）。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node scripts/parity/parity-dom.mjs TableCell   # ✅
node_modules/.bin/vitest run packages/core/src/components/Table/TableCell.test.ts   # ✅
```

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。