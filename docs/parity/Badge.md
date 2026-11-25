# Badge 一致性报告

- 官方来源：`packages/core/src/Badge/Badge.tsx`（396 行）+ `Badge.doc.mjs` + `index.ts`
- Vue 实现：`packages/core/src/components/Badge/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**
- 覆盖：`Badge.fixtures.ts` 21 条；14 个内置变体（neutral/info/success/warning/error/blue/cyan/green/orange/pink/purple/red/teal/yellow）、字符串/数字/空/RTL/双向弱字符标签、字符串 icon、className
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs Badge` → fixtures ✅ 21 / ❌ 0
  - `node scripts/parity/parity-css.mjs Badge` → keys 17 · ✅ 17 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer ✅
  - `node_modules/.bin/vitest run packages/core/src/components/Badge` → 28/28 ✅
  - `node scripts/audit-contract.mjs` → 6 件套齐全

## DOM 一致性

官方 SSR 与 Vue SSR 逐字符核对（哈希类忽略）：

```html
<span class="astryx-badge" data-variant="neutral" title="Active">
  <span dir="ltr" class="astryx-badge__label">Active</span>
</span>
```

- 稳定类 `astryx-badge` + `data-variant` **始终输出**（14 变体逐项）✅
- 字符串/数字标签：`title` 全文 + 标签 `dir="ltr"`（无强 RTL 字符时）✅；强 RTL 标签不输出 `dir` ✅
- 空标签（`''`）：不输出 `title`、不加撑高修饰类（官方 `isRenderable`）✅
- `icon` 直接渲染在标签前、无包裹元素 ✅；`className` 透传与合并 ✅

## 样式映射（14 变体逐项核对官方 `variants`）

| 变体 | background-color | color |
| --- | --- | --- |
| neutral | `var(--_button-on-fill, var(--color-neutral))` | `var(--_button-fill, var(--color-text-primary))` |
| info/success/warning/error | `var(--color-<status>)` | `var(--color-on-<status>)` |
| blue/cyan/green/orange/pink/purple/red/teal/yellow | `var(--color-background-<color>)` | `var(--color-text-<color>)` |

语义变体另有 `@media (forced-colors: active)` 下 `1px solid CanvasText` 轮廓（`outline-offset: -1px`）。
base/grows/label 三组声明逐条照抄；`min-height: 1lh` 由内部修饰类 `astryx-badge--has-label` 承载。

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 内部类 `astryx-badge--has-label` / `astryx-badge__label` | ADR-1（StyleX 哈希类不可移植） | 内部类不承诺稳定；主题契约只在根元素 `data-variant` |
| `xstyle` 接受普通 CSS 对象 | ADR-5 | 语义等价 |
| 富标签插槽不写 `title`/`dir` | 官方注释：rich label 是子树，不能安全扁平化 | 与官方行为一致 |

## 未覆盖 / 后续

- 无（无测量/虚拟化/浮层依赖）。
