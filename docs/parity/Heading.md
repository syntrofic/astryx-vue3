# Heading 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的 `packages/core/src/Heading/Heading.tsx`（380 行）、
  `src/Heading/index.ts`（34 行）、共享样式 `src/Text/text.stylex.ts`（364 行）、
  `src/Text/Heading.doc.mjs`。
- Vue 实现：`packages/core/src/components/Heading/`
  （`Heading.vue` / `Heading.types.ts` / `Heading.fixtures.ts` / `Heading.test.ts` / `index.ts` / `README.md`）。
  共享模块按官方 import 图从 `../Text/` 引用：`useTruncation` / `useTruncationTooltipInterest` /
  `TruncationTooltip.vue`（官方 `Heading.tsx` 即 `import '../Text/*'`）。
- **结论：DOM ✅ / 样式 ✅（L3 工具标「覆盖不足 ⚠️」，共享样式模块限制，非实现缺陷）/ 行为 ✅**

## 覆盖

- fixtures **34** 条：`level` 1–6、`type` display-1/2/3、`weight` 4 个、`accessibilityLevel`
  相同/不同、`color` 6 个、`display` inline、`justify` center/end、`textWrap` balance/pretty、
  `maxLines` 1/2（含关闭 tooltip / 指定方位 / break-all）、capsize、strikethrough、组合项。
- 组件单测 **11** 例：每个 level→h1–h6 映射、data-level/type/weight/color、aria-level 相同/不同、
  非法 level 回退 h2 + `useDevWarning` 一次、单行/多行截断（内联 `-webkit-line-clamp`）、
  修饰类、SSR 不挂 tooltip、插槽内容。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs Heading
#   Heading（34 fixtures）→ fixtures ✅ 34 / ❌ 0

node scripts/parity/parity-css.mjs Heading
#   ⚠️ 覆盖不足（非实现缺陷）：spec 无本地 styleKeys（样式来自 importedStyleModules: Text.json, utils.json, hooks.json）
#   keys 0 · 覆盖 ⚠️ 不足 · @layer astryx-base ✅   → 无 ❌

node_modules/.bin/vitest run packages/core/src/components/Heading/Heading.test.ts
#   11 passed
```

### 为什么 L3 是「覆盖不足 ⚠️」而不是逐 key 比较

`docs/specs/css/Heading.json` 没有本地 `styleKeys`：`Heading.tsx` 不定义自己的 `stylex.create`，
全部样式来自 `src/Text/text.stylex.ts`（`importedStyleModules`）。parity-css 无法把共享模块的
声明归属到 Heading，因此按 README §4.2 标 ⚠️ 覆盖不足（不计失败）。
实际实现已逐条抄录 Heading 用到的全部 style key（`colorStyles`、`sizeByLevelStyles` 1–6、
`sizeByTypeStyles` display-1/2/3、`defaultWeightByTypeStyles` display-1/2/3、`weightStyles`、
`displayStyles`、`truncationStyles`、`wordBreakStyles`、`textWrapStyles`、`justifyStyles`、
`capsizeStyles`、`decorationStyles`、`truncationTooltipStyles.content`），声明在
`Heading.vue` 的 `@layer astryx-base` 中；Text 的 L3（同源 spec，62/62 ✅）可作为交叉验证。

## 已登记偏差

1. **跨目录私有 import**：`Heading.vue` 从 `../Text/useTruncation.ts`、`../Text/TruncationTooltip.vue`、
   `../Text/useTruncationTooltipInterest.ts` 相对引用。这与官方模块图一致
   （官方 `Heading.tsx` 从 `../Text/*` 导入），但项目契约默认禁止组件目录间私有 import；
   此处作为「同族组件、镜像官方 import 图」的例外登记。
2. **不反射 `display`/`justify`/`textWrap`/`wordBreak`/`hasCapsize`/`hasStrikethrough`/`maxLines`**：
   官方 `themeProps('heading', {level, color, type, weight})` 只反射这四个；其余用内部修饰类
   `astryx-heading--*`（parity:dom 忽略）。
3. **`justify='start'` 始终输出修饰类**：为让样式声明与官方 style key 集合对应，
   `text-align: start` 显式声明（视觉与浏览器默认一致）。
4. **非法 `level` 警告时机**：官方 `useDevWarning` 在 effect（提交后）警告并去重；Vue `useDevWarning`
   在 `onMounted`/依赖变化后判定，SSR 不警告（与官方 SSR 一致）。
5. **自定义 `type`/`color` 回退**：官方 custom type 保留 level 基线、custom color 回退 primary；
   Vue 用 `data-type`/`data-color` 选择器 + 主题层覆盖表达，语义等价。
6. **无 `displayName` 静态属性**：Vue 组件名 `AstryxHeading`。

## 缺口（GAP 依赖见 docs/09）

与 Text 相同（共享同一套截断/tooltip 模块）：

| 位置 | 依赖 | 当前状态 | 后续 |
| --- | --- | --- | --- |
| `../Text/TruncationTooltip.vue` | **Tooltip / Layer** | ✅ 已接线（2026-11-25，经 Text）：直接组合 `<Tooltip anchor placement>` | — |
| `useTruncation` | **sharedResizeObserver / sharedMutationObserver** | 复用共享观察器，尺寸或文本变化时重测 | 本轮未跑自动验收 |
| `../Text/textClampContext.ts` | Layer/layerScopedContext | **TEMP-PENDING（G12）**：普通 InjectionKey | Heading 不读取该 context，仅受 Text 侧影响 |

## 未覆盖

- 截断 tooltip 的 L5 视觉（定位翻转/碰撞检测）未做像素回归；L2 只比较 SSR 首帧，交互由 Text 单测覆盖。
- 非法 `level` 的「每实例只警告一次」在生产构建下的行为（依赖 bundler 替换 `process.env.NODE_ENV`）。

## 主题 census 对齐（2026-11-28，oracle PartData 门禁）

- 同 Text：`justify` 为 `start` 时不输出 `astryx-heading--justify-start`（官方不设 `text-align`）。

门禁：`scripts/theme-editor-preview/theme-editor-census-oracle-parity.test.mjs`（对照 `oracle-census.generated.json`）。
