# Table Body

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Table & List / Table · 官方源码 `Table`（16761 行）

<tbody> wrapper for children mode. Holds the data rows. A row must sit inside a section: <table> cannot contain a <tr> directly, because the HTML parser inserts an implied <tbody> when it parses server-rendered markup and React does not when it renders on the client, so rows written straight into Table mismatch on hydration. The data-driven data={...} mode renders this element itself; in children mode it is yours to supply.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` | ✅ | `` | The <tbody> rows. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization. Must be a stylex.create() value: not an inline style object like style={{}}. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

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

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。