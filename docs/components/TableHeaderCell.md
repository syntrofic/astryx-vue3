# Table Header Cell

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Table & List / Table · 官方源码 `Table`（16761 行）

<th> wrapper that reads TableContext to apply density padding, semibold weight, secondary text color, and divider borders when used inside Table.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` |  | `` | Header cell content. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# TableHeaderCell 一致性报告

- 官方来源：`packages/core/src/Table/TableHeaderCell.tsx`（245 行）
- Vue 实现：`packages/core/src/components/Table/TableHeaderCell.vue`（与 Table 同目录，parity-dom 按 `TableHeaderCell.fixtures.ts` 发现）
- 结论：DOM ✅ / 样式 ✅（无自有 StyleX 声明，n/a）/ 行为 ✅
- 覆盖：fixtures 见 `TableHeaderCell.fixtures.ts`（parity-dom 全绿）

## DOM / 属性对照

- `<th class="astryx-table-header-cell">` + 默认插槽；`scope` 透传。
- 无 Table 上下文：裸 `<th>`，不输出 `data-density`；在 Table 内：`data-density` 反射 density。
- 样式（表头字重/颜色/密度/分隔线/截断）由 Table 的后代规则提供；无自有 StyleX 声明（n/a）。
- **截断表头的键盘焦点 tooltip 已接线（2026-11-25，W10-A01）**：新增
  `Table/useCutTextOnKeyboardFocus.ts`（`isTextCut` / `visibleText` / `overflows` /
  `isLeftOut` 逐行移植），`textOverflow='truncate'` 时 `focusin` 落在被裁剪单元格内 →
  渲染 sibling 模式 `<Tooltip :anchor :content :is-open>`（官方 `UndescribedTooltip`）；
  `focusout` / `pointerdown` 关闭。
- 偏差：官方用 `useInteractionModalityTracking` 区分键盘/指针聚焦，Vue 版以
  `:focus-visible` 判定（官方主判据）；官方 `UndescribedTooltip` 不在锚点写
  `aria-describedby`，Vue 复用通用 Tooltip 会写（DOM 仅在打开时出现差异）。
  未接线（SSR DOM 不受影响）；`contextMenuActions` 不注入菜单层。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node scripts/parity/parity-dom.mjs TableHeaderCell   # ✅
node_modules/.bin/vitest run packages/core/src/components/Table/TableHeaderCell.test.ts   # ✅
```

## P4 接线（2026-11-25，w14-wiring）

- 测试：TableHeaderCell 6 例（新增截断 tooltip 3 例：截断模式弹出、wrap 模式不弹、
  失焦关闭）。`contextMenuActions` 仍属 W10-A09 未接线。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。