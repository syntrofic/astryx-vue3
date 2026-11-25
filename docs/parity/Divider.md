# Divider 一致性报告

- 官方来源：`packages/core/src/Divider/Divider.tsx`（248 行）+ `src/Divider/index.ts` + `src/Divider/Divider.doc.mjs`
- Vue 实现：`packages/core/src/components/Divider/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**
- 覆盖：`Divider.fixtures.ts` 12 条；variants：orientation 2 值、variant 2 值、label（文本/数字 0/空字符串）、label+strong、vertical+label、isFullBleed 两方向及带标签
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs Divider` → fixtures 12/12 ✅（工具已将生成 id 归一化：React `_R_0_` ≡ Vue `v-0`）
  - `node scripts/parity/parity-css.mjs Divider` → keys 10 · ✅ 10 · ⚠️ 0 · ❌ 0 · 多余属性 0
  - `node_modules/.bin/vitest run packages/core/src/components/Divider/Divider.test.ts` → 13/13 ✅

## DOM 一致性

```html
<div role="separator" aria-orientation="horizontal" class="astryx-divider …"
     data-variant="subtle" data-orientation="horizontal"><div class="…"></div></div>

<div role="separator" aria-orientation="horizontal" aria-labelledby="…" class="astryx-divider …"
     data-variant="strong" data-orientation="horizontal">
  <div class="…"></div><div id="…">or</div><div class="…"></div>
</div>
```

- `role="separator"` / `aria-orientation` 覆盖调用方（官方显式属性在 `...props` 之后）✅
- `aria-labelledby` 解析：调用方 > （有 label 且无 `aria-label` 时）label `id` ✅
- label 可渲染判定照抄 `isRenderable`：`0` 渲染、`''`/null/布尔不渲染 ✅
- `data-variant` / `data-orientation` 总是输出（默认 `subtle` / `horizontal`）✅
- 线/标签为内部类，稳定类与 data 契约不变 ✅

## 样式映射

| 官方 | 选择器 | 声明 |
| --- | --- | --- |
| `baseStyles.horizontal` | `.astryx-divider[data-orientation='horizontal']` | `display:flex; align-items:center; width:100%` |
| `baseStyles.vertical` | `.astryx-divider[data-orientation='vertical']` | `display:inline-flex; flex-direction:column; align-items:center; height:100%` |
| `lineStyles.horizontalLine` | `.astryx-divider__line--horizontal` | `height: var(--border-width); flex-grow:1; flex-shrink:1` |
| `lineStyles.verticalLine` | `.astryx-divider__line--vertical` | `width: var(--border-width); flex-grow:1; flex-shrink:1` |
| `lineStyles.subtle` | `.astryx-divider__line--subtle` | `background-color: var(--color-border)` |
| `lineStyles.strong` | `.astryx-divider__line--strong` | `background-color: var(--color-border-emphasized)` |
| `labelStyles.label` | `.astryx-divider__label` | `flex-shrink:0; padding-inline: var(--spacing-3); font-size: var(--text-supporting-size); line-height: var(--text-supporting-leading); color: var(--color-text-secondary)` |
| `labelStyles.verticalLabel` | `.astryx-divider__label--vertical` | `padding-inline: 0; padding-block: var(--spacing-3)` |
| `fullBleedStyles.horizontal` | `.astryx-divider__full-bleed-horizontal` | 负 inline margin + `width: calc(100% + start + end)`（`--container-padding-inline-*`，fallback `0px`） |
| `fullBleedStyles.vertical` | `.astryx-divider__full-bleed-vertical` | 负 block margin + `height: calc(…)`（`--container-padding-block-*`） |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| `label` 的 ReactNode → `label` prop（文本/数字）+ `#label` 插槽 | Vue 插槽惯用法（ADR-5） | 任意节点用插槽；文本可迁移 |
| label `id` 由 Vue `useId()` 生成，格式与 React `useId` 不同 | 框架生成 | 仅内部引用；parity 归一化 id 后一致 |
| 线/标签用内部类（`astryx-divider__*`） | ADR-1 | 主题仍可通过 `.astryx-divider[data-variant]` 覆写 |
| `xstyle` 为普通 CSS 对象 | ADR-5 | 语义等价 |
| `ref` 为 `defineExpose({el})` | ADR-5 | `ref.value.el` |

## 未覆盖 / 后续

- 无。
