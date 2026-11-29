# StackItem 一致性报告

- 官方来源：`packages/core/src/Stack/StackItem.tsx`（180 行）+ `src/Stack/stackItem.stylex.ts`（140 行）+ `hooks/StackItemScrollRegion.tsx` + `hooks/useScrollRegionProps.ts`
- Vue 实现：`packages/core/src/components/Stack/StackItem.vue`（与 Stack 同目录，匹配官方 `src/Stack/` 布局）
- 结论：**DOM ✅（SSR）/ 样式 ✅ / 行为 ✅（客户端滚动区自动命名已接入共享 `useScrollRegionProps`）**
- 覆盖：`StackItem.fixtures.ts` 11 条；variants：size（fill/static）、crossAlignSelf 4 值、isScrollable、as（span/li）、fill+scrollable 组合
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs StackItem` → fixtures 11/11 ✅（工具已支持「目录内非同名组件」发现）
  - `node scripts/parity/parity-css.mjs Stack` → StackItem 的 7 个 style key（reset / crossAlignSelf×4 / fill / static）包含在内，36/36 ✅
  - `node_modules/.bin/vitest run packages/core/src/components/Stack/StackItem.test.ts` → 16/16 ✅（含 7 条客户端溢出测量/命名用例）

## DOM 一致性（SSR）

```html
<div class="astryx-stack-item …">Item</div>
<div class="astryx-stack-item …" data-size="fill">Item</div>
<span class="astryx-stack-item …" role="group" aria-label="L">Item</span>
```

- 稳定类 `astryx-stack-item` ✅；`data-size` 仅传入时输出（默认 `static` 不反射）✅
- `isScrollable` SSR 不新增 role/aria-label（官方状态初始未溢出）✅；调用方 `role`/`aria-label` 原样透传 ✅
- 最小尺寸重置/尺寸/对齐/滚动用内部类，不额外输出 `data-*` ✅

## 样式映射（官方 style key → 我们的选择器）

| 官方 | 选择器 | 声明 |
| --- | --- | --- |
| `minSizeResetStyles.reset` | `.astryx-stack-item__reset` | `min-height: 0; min-width: 0`（总是应用） |
| `sizeStyles.fill` | `.astryx-stack-item__size-fill` | `flex-grow: 1` |
| `sizeStyles.static` | `.astryx-stack-item__size-static` | `flex-grow: 0; flex-shrink: 0`（默认） |
| `crossAlignSelfStyles.*` | `.astryx-stack-item__cross-align-self-*` | `align-self: flex-start/center/flex-end/stretch` |
| `overflowStyles.scrollable` | `.astryx-stack-item__scrollable` | `overflow: auto` |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 无 StyleX 原子类 → 内部类 | ADR-1 | 实现细节 |
| `xstyle` 为普通 CSS 对象 | ADR-5 | 语义等价 |

## 未覆盖 / 后续

- 客户端滚动区自动命名已对齐：`useScrollRegionProps` + `observeMainOverflow` + i18n 译文；只有可滚动、无 caller role 且内容实际溢出时才输出命名 group。
- `parity:dom` 目前无法对 StackItem 单独指定「组件名」，但已能按 fixtures 文件发现并跑通（11/11 ✅）；L3 由 Stack spec 聚合覆盖。
