# Text 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的
  `packages/core/src/Text/Text.tsx`（363 行）、`src/Text/text.stylex.ts`（364 行，与 Heading 共享）、
  `src/Text/useTruncation.ts`（208 行）、`src/Text/TruncationTooltip.tsx`（362 行）、`src/Text/index.ts`（65 行）、
  `src/Text/Text.doc.mjs`。
- Vue 实现：`packages/core/src/components/Text/`
  （`Text.vue` / `Text.types.ts` / `Text.fixtures.ts` / `Text.test.ts` / `index.ts` / `README.md`
  + 内部模块 `useTruncation.ts` / `useTruncationTooltipInterest.ts` / `TruncationTooltip.vue` /
  `textClampContext.ts` / `resolvers.ts`）。
- **结论：DOM ✅ / 样式 ✅ / 行为 ✅（截断 tooltip 已接 Tooltip/Layer；剩余差异见下）**

## 覆盖

- fixtures **57** 条：`type` 9 个内置值、`size` 11 个、`color` 6 个、`weight` 4 个、
  `display` 2 个、`justify` center/end、`textWrap` 4 个、`maxLines` 1/2/3、
  `hasTruncateTooltip` false/below、`wordBreak` 2 个、`as` 7 个标签、capsize/strikethrough/tabular、
  组合项。
- 组件单测 **13** 例：SSR 结构/反射属性、每个 type、size+color、supporting 默认 secondary、
  多态 `as`、单行/多行截断（内联 `-webkit-line-clamp`）、display 强制 block、装饰修饰类、
  tooltip 关闭分支、`useTruncation` 单行溢出测量（命中/未命中）。

## 验收记录（可复现）

```bash
export PATH=$REPO_ROOT/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs Text
#   Text（57 fixtures）→ fixtures ✅ 57 / ❌ 0

node scripts/parity/parity-css.mjs Text
#   keys 62 · ✅ 62 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/Text/Text.test.ts
#   13 passed
```

L2 细节：多行截断两侧都输出**内联** `style="-webkit-line-clamp:2"`（官方 `Text.tsx` L289-290 的
React inline style；ADR-4 2026-11 修订：动态值形态必须镜像官方编译产物，不再用类 + CSS 变量）。

## L3 style key 明细（`docs/specs/css/Text.json`，62 keys 全 ✅）

| 组（官方 stylex.create 变量） | keys | 结果 |
| --- | --- | --- |
| `colorStyles` | primary、secondary、disabled、placeholder、accent、inherit | ✅ 6/6 |
| `weightStyles` | normal、medium、semibold、bold | ✅ 4/4 |
| `defaultWeightByTypeStyles` | body、large、label、code、supporting、display-1/2/3、inherit | ✅ 9/9 |
| `sizeByTypeStyles` | body、large、label、code（含 font-family）、supporting、display-1/2/3、inherit | ✅ 9/9 |
| `sizeByLevelStyles` | 1–6（`text.stylex.ts` 共享给 Heading） | ✅ 6/6 |
| `sizeStyles` | 4xs、3xs、2xs、xsm→`--font-size-xs`、sm、base、lg、xl、2xl、3xl、4xl | ✅ 11/11 |
| `displayStyles` | inline、block（含 `overflow-wrap: var(--_astryx-text-overflow-wrap, break-word)`） | ✅ 2/2 |
| `truncationStyles` | singleLine、multiLine | ✅ 2/2 |
| `wordBreakStyles` | break-word、break-all | ✅ 2/2 |
| `textWrapStyles` | wrap、nowrap、balance、pretty | ✅ 4/4 |
| `capsizeStyles` | enabled（text-box-edge/text-box-trim/block） | ✅ 1/1 |
| `decorationStyles` / `tabularNumbersStyle` | strikethrough / enabled | ✅ 2/2 |
| `justifyStyles` | start、center、end | ✅ 3/3 |
| `truncationTooltipStyles` | content（max-width / word-break） | ✅ 1/1 |

说明：`sizeByLevelStyles` 只被 Heading 使用，但 L3 spec 以 `text.stylex.ts`（Text 目录下的共享模块）
为 Text 的样式源，因此 Text 的 SFC 也完整抄录该组声明（选择器 `data-level` 在 Text 上不会命中；
Heading.vue 因是实际使用点而重复声明——Vue 无法跨组件复用原子类，属已登记的实现方式差异）。

## 已登记偏差

1. **不反射 `weight`/`display`/`justify`/`textWrap`/`wordBreak`/`hasCapsize` 等视觉 props**：
   官方 `themeProps('text', …)` 只反射 `type`/`size`/`color`（`Text.doc.mjs` theming.targets），
   其余视觉状态在官方由 StyleX 原子类承载。Vue 版用内部修饰类
   `astryx-text--truncate-single|--truncate-multi|--display-inline|--display-block|--weight-*|
   --justify-*|--text-wrap-*|--capsize|--strikethrough|--tabular|--break-*`。
   内部类不承诺稳定，parity:dom 归一化忽略；消费者覆写请用无层 CSS 或 `xstyle`。
2. **`justify='start'` 也输出修饰类**：官方对 start 不下发 `justifyStyles.start`（浏览器默认），
   Vue 版为让 L3 的 style key 一一对应而始终输出 `--justify-start`（`text-align: start`，视觉等价）。
3. **自定义 `type`/`color` 的回退**：官方对 custom type 应用 `body` 基线、对 custom color 应用
   `primary` 基线（`resolveStyleType` / `resolveStyleColor`），实际视觉来自主题层
   `.astryx-text[data-type='<custom>']` / `[data-color='<custom>']`。Vue 用
   `:not(:where(内建值))` 选择器表达同一基线回退。
4. **`className` 迁移别名**：Vue 主用 `class`；同时接受 `className` prop 便于 React 代码迁移（ADR-5）。
5. **无 `displayName` 静态属性**：Vue 组件名 `AstryxText`（`defineOptions`）。

## 缺口（等待依赖组件/共享层落地后替换；GAP 依赖见 docs/09）

| 位置 | 依赖 | 当前状态 | 后续 |
| --- | --- | --- | --- |
| `Text/TruncationTooltip.vue` | **Tooltip / Layer** | 0.7.23 用 `TruncationTooltipSurface` 关闭重复描述，`TooltipPresentInterestContext` 交接首次交互。 | 原有描述不变 |
| `Text/textClampContext.ts` | **Layer/layerScopedContext** | **TEMP-PENDING（G12）**：普通 `InjectionKey`（默认 false）。官方 layer-scoped，Layer 边界会重置为 false | G12 落地后改 layer-scoped |
| `useTruncation` | **sharedResizeObserver / sharedMutationObserver** | 复用共享观察器，尺寸或文本变化时重测 | 本轮未跑自动验收 |
| `Text/useTruncationTooltipInterest.ts` | Tooltip 模块加载器 | 通过 `createModuleLoader` 按需加载提示组件。 | 聚焦、悬停与轻点各自记录首次交互。 |

## 未覆盖 / 已知限制

- 0.7.23 的截断提示沿用共享 Tooltip 的浮层行为。默认提示只补充视觉内容，
  保留文本原有的 `aria-describedby`。单测覆盖 SSR、首次挂载和已有描述。
  定位碰撞与真机触摸识别仍需独立验证。
- `_astryx-text-overflow-wrap` 私有变量（官方容器传递 `overflow-wrap: anywhere`）由 Text 读取；
  传递方（Banner/EmptyState 等容器）尚未移植，暂无法端到端验证。
- `useTruncation` 的 `isExpanded` 分支逻辑已移植，但暂未有消费者（Lightbox 未移植）。

`ProseElement` 和 `TextXStyleAllowed` 已由 Text 子路径导出。

## 主题 census 对齐（2026-11-28，oracle PartData 门禁）

- `justify` 为 `start` 时不再输出 `astryx-text--justify-start`：官方 `justify !== 'start' && justifyStyles[justify]`，start 不设 `text-align`（继承父级）。规则保留以对齐 L3。

门禁：`scripts/theme-editor-preview/theme-editor-census-oracle-parity.test.mjs`（对照 `oracle-census.generated.json`）。
