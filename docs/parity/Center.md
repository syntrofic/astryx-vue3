# Center 一致性报告

- 官方来源：`packages/core/src/Center/Center.tsx`（251 行）+ `src/Center/index.ts` + `src/Center/Center.doc.mjs`
- Vue 实现：`packages/core/src/components/Center/`
- 结论：**DOM ✅ / 样式 ✅（1 ⚠️：ADR-4 动态样式间接，已批准模式）/ 行为 ✅**
- 覆盖：`Center.fixtures.ts` 16 条；variants：axis 3 值、isInline、width/height/maxWidth/minHeight（数字与字符串、单独与组合）、padding 四边解析与边覆盖、vertical-sized 组合
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs Center` → fixtures 16/16 ✅
  - `node scripts/parity/parity-css.mjs Center` → keys 5 · ✅ 4 · ⚠️ 1（`sizing` 动态样式）· ❌ 0 · 多余属性 0
  - `node_modules/.bin/vitest run packages/core/src/components/Center/Center.test.ts` → 8/8 ✅

## DOM 一致性

```html
<div class="astryx-center …" data-axis="both">…</div>
<div class="astryx-center …" data-axis="vertical" style="--x-width:300px;--x-maxWidth:80ch">…</div>
```

- 稳定类 `astryx-center` ✅；`data-axis` 总是输出（默认 `both`）✅
- 尺寸：官方 StyleX 动态样式（逐属性类 + 内联 CSS 变量）；Vue 版为逐属性内部类 + 内联
  `--astryx-center-width|height|max-width|min-height`（ADR-4 可读变量名）✅
- **逐属性条件化**：官方 StyleX 在某属性为 null 时不输出该属性动态类（dist SSR 核对：默认 Center 无动态类），
  Vue 版同样只在 prop 非 null 时挂类，避免祖先同名变量串扰 ✅
- 调用方 attrs（id/role/aria-*/data-*/事件/class/style）透传；无尺寸 prop 时不输出 `style` 属性 ✅

## 样式映射（官方 style key → 我们的选择器）

| 官方 | 选择器 | 声明 |
| --- | --- | --- |
| `styles.base` | `.astryx-center` | `display: flex` |
| `styles.inline` | `.astryx-center__inline` | `display: inline-flex` |
| `styles.alignItemsCenter` | `.astryx-center[data-axis='both'\|'vertical']` | `align-items: center` |
| `styles.justifyContentCenter` | `.astryx-center[data-axis='both'\|'horizontal']` | `justify-content: center` |
| `dynamicStyles.sizing` | `.astryx-center__width/__height/__max-width/__min-height` | `width/height/max-width/min-height: var(--astryx-center-*)` |
| padding 4 个 per-edge 集合 | `.astryx-layout__padding-*-<step>` | 共享 Layout 模块（`0→--spacing-0` … `10→--spacing-10`，逐项核对） |

内联样式覆盖顺序（官方 `mergeProps(themeProps, stylex.props(…dynamic, xstyle), className, style)`）：
动态变量 → `xstyle` → 调用方 `style`。

## ⚠️ 说明（`sizing` 动态样式）

`parity:css` 对官方 `dynamicStyles.sizing(width,height,maxWidth,minHeight)` 的动态值无法在源码层求值，
Vue 侧对应 `var(--astryx-center-*)` 类规则——这是 ADR-4 **已批准模式**（工具已按 `${prop}: 官方动态值
${param} → var(--astryx-*)（已批准模式）` 报告 ⚠️）。声明属性集合（width/height/max-width/min-height）
与官方一致，无缺失/多余。

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 动态尺寸变量名 `--astryx-center-*`（官方 `--x-width` 等） | ADR-4（可读变量名） | 等价；消费者可用无层 CSS 覆写 |
| `xstyle` 为普通 CSS 对象 | ADR-5 | 语义等价 |
| `ref` 为 `defineExpose({el})` | ADR-5 | `ref.value.el` |

## 未覆盖 / 后续

- 无。
