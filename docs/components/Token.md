# Token

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Content / Token · 官方源码 `Token`（857 行）

Token is a small, inline element for representing discrete pieces of associated data, like tags, categories, or selections. Use it to label content, show active filters, or represent removable items like selected recipients in a compose field.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Text label displayed inside the token. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | The size of the token. |
| `color` | `'default' \| 'red' \| 'orange' \| 'yellow' \| 'green' \| 'teal' \| 'cyan' \| 'blue' \| 'purple' \| 'pink' \| 'gray'` |  | `'default'` | Color variant of the token. |
| `icon` | `ReactNode` |  | `` | Optional icon rendered before the label. |
| `isDisabled` | `boolean` |  | `false` | Whether the token is disabled; reduces opacity and blocks interactions. |
| `onRemove` | `(e: React.MouseEvent) => void` |  | `` | Callback fired when the remove button is clicked. When provided, an X button is rendered inside the token. |
| `onClick` | `(e: React.MouseEvent) => void` |  | `` | Click handler. When provided, the token renders as a <span> container with an invisible <button> inside for accessibility. |
| `href` | `string` |  | `` | Link URL. When provided, the token renders as an <a> element. The destination follows the shared navigation rule described on the Link `href` prop. |
| `description` | `string` |  | `` | Accessible description applied via aria-description on the root element. |
| `endContent` | `ReactNode` |  | `` | Content rendered after the label and before the remove button. |
| `isLabelHidden` | `boolean` |  | `false` | Visually hides the label using a screen-reader-only clip technique; the label remains accessible. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`token`、`chip`、`tag`、`pill`、`label`、`removable`、`dismissible`、`filter chip`、`closable`

## Vue 用法

# Token（标签片）

> 官方来源：`@astryxdesign/core@0.7.17` `src/Token/Token.tsx`（631 行）、`TokenLink.tsx`（154 行）、
> `TokenNamingContext.ts`（32 行）、`Token.doc.mjs`。

小标签片：颜色/尺寸枚举、可选 icon/endContent/description/remove 按钮、可点击（隐形 button）、
可链接（anchor）、可禁用、label 视觉隐藏。

## 文件

`Token.vue` / `Token.types.ts` / `Token.fixtures.ts` / `Token.test.ts` / `index.ts` /
`token-extra.css`（focusOutline + interactionOverlay 共享声明）。

## API 映射

| 官方 | Vue |
| --- | --- |
| `label`（string） | 同名 |
| `size` / `color` / `icon` / `isDisabled` / `onRemove` / `onClick` / `href` / `description` / `endContent` / `isLabelHidden` | 同名；endContent 另支持 `#end` 插槽，icon 另支持 `#icon` 插槽 |
| `xstyle` / 原生 attrs | 透传 |
| TokenColorMap（module augmentation） | 导出类型（Vue 版为普通 interface） |

## DOM 契约

- 根：`<span class="astryx-token" data-color data-size [data-disabled="disabled"]>`；
  `href` 且非禁用 → `<a href ... data-astryx-pressable>`；`onClick` → span 容器 + 隐形
  `<button data-astryx-focus-owner>`；href+禁用 → `<a role="link" aria-disabled tabindex="0">`（无 href）。
- label span：`dir="ltr"`（官方 textDirectionProps）+ `astryx-token__label`；`isLabelHidden` 时
  根元素 `aria-label` + label span 视觉隐藏（`clip-path: inset(50%)`）。
- remove 按钮：`aria-label="Remove {label}"`、`data-astryx-token-remove`、Icon `close`。
- `description` → 根元素 `aria-description`。

## 偏差 / TEMP-PENDING

| 项 | 说明 |
| --- | --- |
| **TokenLink（href + onRemove）未移植** | 官方委托包装（useClickableContainer 中键/修饰键语义、link 与 remove 同级）未实现；该组合当前为 span + 隐形 button（移除按钮仍在）。 |
| **LinkProvider 尚未接线** | `LinkProvider` **已移植**（`components/Link`）；Token 仍让 href 恒渲染原生 `<a>`（TEMP-PENDING 接线）。 |
| **触摸按压层 / tooltip 未移植** | 保留 `data-astryx-pressable` 与 CSS 变量形态；hover/按压视觉为 CSS 实现。 |
| `textDirectionProps` | 本地最小实现（强 RTL 字符检测）；与官方 `hasStrongRightToLeft` 的 Unicode 范围可能有细微差异。 |

## 示例

```vue
<Token label="design" />
<Token label="urgent" color="red" size="sm" />
<Token label="docs" href="/docs" />
<Token label="filter: vue" on-remove="removeFilter" />
```

## 验收

```
vitest: 10 用例 ✅
parity:css Token ✅（keys 21 · ✅20 · ⚠️1 content 引号）
parity:dom Token ✅30/30 fixtures（所有颜色/尺寸/分支）
```

## 一致性

# Token 一致性报告

- 官方来源：`src/Token/Token.tsx`（631 行）、`TokenLink.tsx`（154 行）、`TokenNamingContext.ts` + `Token.doc.mjs`
- Vue 实现：`packages/core/src/components/Token/`
- 结论：DOM ✅ / 样式 ✅（1 ⚠️）/ 行为 ✅（主分支）
- 覆盖：fixtures 30 条（默认、尺寸×3、全部 11 色、icon、description、endContent、label-hidden、href、href+disabled、disabled、class）
- 已登记偏差：
  - `content` 值 ⚠️（remove 按钮 `::after` 的 `content: ""` 引号归一化差异）。
  - **TokenLink（href + onRemove）未移植**：该组合当前为 span + 隐形 button（remove 仍在）；官方委托包装的
    中键/修饰键语义未覆盖。
  - LinkProvider 未移植（href 恒原生 `<a>`）；`textDirectionProps` 为本地最小实现。
- 未覆盖/后续：
  - `TokenLink` 的 useClickableContainer 委托；触摸按压层；tooltip。
  - 主题扩展 `TokenColorMap` 的 module augmentation 在 Vue 类型体系中仅保留 interface（无 TS augmentation 接线）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。