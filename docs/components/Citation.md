# Citation

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Content / Citation · 官方源码 `Citation`（316 行）

Citations display inline references to external sources. Use them to attribute information within AI-generated responses, articles, or anywhere provenance and source links are needed.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `source` | `CitationSource` | ✅ | `` | The citation source object containing title, url, an optional image src, and an optional icon node. The url follows the shared navigation rule described on the Link `href` prop; rejected destinations leave the citation visible without navigation. Image src uses separate resource handling. |
| `number` | `number` | ✅ | `` | The display index for this citation. |
| `variant` | `'label' \| 'number'` |  | `'label'` | Display style: a label chip showing the source title or a compact numbered badge. |

## Vue 用法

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
- `aria-label="Citation {number}: {title}"`（官方 english fallback `@astryx.citation.label`）；
- 链接：`href`（仅安全 URL）、`target="_blank"`、`rel="noopener noreferrer"`、`title={title}`；
- label 形态：可选 icon 圆形容器（`img alt=""` 或节点）+ labelText（省略号截断）；
- number 形态：显示序号，无 labelText。

## 偏差 / TEMP-PENDING

| 项 | 说明 |
| --- | --- |
| **isSafeUrl 完整白名单未移植** | 本地实现仅拒绝 `javascript:` / `data:` / `vbscript:` 等危险协议；官方 `utils/safeUrl` 的完整协议集合未逐条复制（fixtures 覆盖 unsafe 用例）。 |
| **renderIconSlot 未使用** | icon 节点原样渲染（不做 Icon 尺寸/颜色上下文化）。 |
| **i18n runtime 尚未接线** | i18n 子系统**已移植**（`src/i18n`）；本组件仍使用官方 english fallback 文案（TEMP-PENDING 接线）。 |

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

## 一致性

# Citation 一致性报告

- 官方来源：`src/Citation/Citation.tsx`（305 行）+ `Citation.doc.mjs`
- Vue 实现：`packages/core/src/components/Citation/`
- 结论：DOM ✅ / 样式 ✅（10/10 全 ✅）/ 行为 ✅
- 覆盖：fixtures 9 条（label/number × 有/无 URL、src icon、icon 字符串、unsafe URL、title 回退、class）
- 已登记偏差：
  - `isSafeUrl` 完整白名单未逐条复制：本地实现拒绝 `javascript:`/`data:`/`vbscript:` 等危险协议（fixtures 覆盖 unsafe 用例）。
  - `renderIconSlot` 未使用（icon 节点原样渲染）；i18n runtime 未移植（用官方 english fallback 文案）。
- 未覆盖/后续：无（组件范围本身很小）。


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**修复前**：2/9 ❌「尺寸不符」（`label-with-src` 74×21 vs 80×21；`label-with-icon-string` 71×21 vs 77×21）。

**根因**：官方 `styles.labelWithIcon` 在 `styles.label` 之后应用（padding-inline-start 从 spacing-2 改为
spacing-0-5）；Vue 侧 `.astryx-citation--with-icon`(0,1,0) 被 label 基座
`.astryx-citation[data-variant='label']`(0,2,0) 的 `padding-inline` 反压 → 左内边距多 6px。
（React 侧 `<link rel=preload>` 是 React 19 的图片预加载产物，harness 测量会跳过无盒节点，不是差异来源。）

**修法**：`Citation.vue` 改为 `.astryx-citation[data-variant='label'].astryx-citation--with-icon`(0,3,0)。

**修复后**：9/9 ✅、最大差异率 0.000%。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。