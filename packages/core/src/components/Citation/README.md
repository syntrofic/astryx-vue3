# Citation（引用标记）

> 官方来源：`@astryxdesign/core@0.7.17` `src/Citation/Citation.tsx`（305 行）+ `Citation.doc.mjs`。

行内引用：`label` 形态（可选来源图标 + 标题 chip）或 `number` 形态（序号徽标）；
安全 URL 才渲染链接（`role="doc-noteref"`，target=_blank + noopener noreferrer），否则 `role="group"`。

## 文件

`Citation.vue` / `Citation.types.ts` / `Citation.fixtures.ts` / `Citation.test.ts` / `index.ts` /
`citation-extra.css`（focusOutline 共享声明）。

## API 映射

| 官方 | Vue |
| --- | --- |
| `source: CitationSource`（title/url/src/icon） | 同名 |
| `number` / `variant: 'label' \| 'number'` | 同名同默认值 |
| `xstyle` / 原生 attrs | 透传 |
| `ref` | 组件 ref → 根元素 |

## DOM / ARIA 契约

- `<a|span class="astryx-citation" data-variant="label|number">`；
- `role="doc-noteref"`（链接）/ `role="group"`（非链接）；
- 可访问名称使用活动语言。英文回退为 `Citation {number}: {title}`。
- 链接：`href`（仅安全 URL）、`target="_blank"`、`rel="noopener noreferrer"`、`title={title}`；
- label 形态：可选 icon 圆形容器（`img alt=""` 或节点）+ labelText（省略号截断）；
- number 形态：显示序号，无 labelText。

引用使用共享 URL 检查、图标渲染和组件翻译器。来源链接保留 `noopener noreferrer`，图标不加入可访问名称。

## 示例

```vue
<Text>See the annual report<Citation :source="{title:'Annual report', url:'https://example.com/report'}" :number="1" /></Text>
<Citation :source="{title:'Survey'}" :number="2" variant="number" />
```

## 验收

```
vitest: 6 用例 ✅
parity:css Citation ✅（keys 10 · ✅10）
parity:dom Citation ✅9/9
```
