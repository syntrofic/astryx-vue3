# Input Group Text

> 状态：**todo** · Tier 3 · 表单 · 官方分类：Form Controls / Field · 官方源码 `InputGroup`（535 行）

A prefix or suffix text element rendered inside InputGroup. Displays text or icons.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` | ✅ | `` | Text or icon content. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value: not an inline style object like style={{}}. |
| `className` | `string` |  | `` | CSS class name(s). |
| `style` | `React.CSSProperties` |  | `` | Inline styles. |
| `ref` | `React.Ref<HTMLDivElement>` |  | `` | Ref forwarded to the text cell element. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# InputGroupText 一致性报告

- 官方来源：`packages/core/src/InputGroup/InputGroupText.tsx`（120 行）+
  `groupStyles.ts`（成员标记）+ `utils/textDirection.ts` + `InputGroupText.doc.mjs`
- Vue 实现：`packages/core/src/components/InputGroup/InputGroupText.vue` +
  `textDirection.ts` + `groupStyles.ts`
- 结论：DOM ✅（5 fixtures）/ 样式 ✅（`text` entry 归在 InputGroup 单元：keys 8 · ✅ 8 · ❌ 0）/
  行为 ✅（单测 8 用例）
- 覆盖：fixtures 5 条：`$`、`https://`（dir=ltr）、阿拉伯语（无 dir）、纯数字（dir=ltr）、
  富节点元素（无 dir）。单测另覆盖：成员标记运行时属性、xstyle/attrs 透传、官方 `styles.text`
  的 `:first-child` / `:last-child` 条件边角。
- 已登记偏差 / 说明：
  1. **运行时属性**：`data-astryx-input-group-item=""` 逐字符保留（官方预构建 CSS 用它定位组成
     员）。Vue SSR 对空字符串 attribute 输出无值形态（`data-astryx-input-group-item`），DOM
     语义（`getAttribute` 为 `""`）与官方一致，parity:dom 归一化后相同。
  2. **方向判定**：官方 `textDirectionProps(children)` 只对 string/number children 判定；Vue 版
     从默认插槽还原「单个 Vue Text VNode」场景，元素/富节点不判定（与官方一致）。
     `firstStrongDirection` 的 STRONG_RTL 正则逐字复制。
  3. **样式归并**：InputGroupText 没有独立组件目录（官方「组件=目录」映射到 InputGroup），
     因此 `parity:css InputGroupText` 会提示找不到组件；其声明包含在 `parity:css InputGroup`
     的 `text` entry 中（✅）。
- 未覆盖：无。
- 验收命令：
  ```bash
  node_modules/.bin/vitest run packages/core/src/components/InputGroup/InputGroupText.test.ts
  node scripts/parity/parity-dom.mjs InputGroupText
  node scripts/parity/parity-css.mjs InputGroup   # text entry 覆盖本组件
  ```

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。