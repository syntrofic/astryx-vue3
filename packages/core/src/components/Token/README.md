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
- remove 按钮使用当前语言的可访问名称、`data-astryx-token-remove` 和 Icon `close`。
- `description` → 根元素 `aria-description`。

链接经过 LinkProvider。带移除动作的链接将主链接和移除按钮作为同级元素，普通点击、修饰键及中键走共享点击委托。禁用的动作仍能获得焦点。`TokenColorMap` 支持主题扩展。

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
