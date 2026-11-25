# Heading

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：Content / Heading · 官方源码 `Heading`（414 行）

Semantic heading component that renders h1-h6 elements with themed styling, themed sizing via type scale tokens, and line-clamp truncation.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `level` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | ✅ | `` | Heading level. Determines the semantic HTML element (h1-h6) and the visual styling from the theme (unless `type` is set). Pass it on every heading: without a level from 1 to 6, the heading renders as `h2` and warns in development. |
| `type` | `'display-1' \| 'display-2' \| 'display-3'` |  | `` | Display type variant. Overrides the visual styling from `level` with display-scale sizing (larger, lighter weight, tighter line-height). Themes may add custom visual types. The `level` still determines the HTML element for accessibility. Use for hero banners, marketing headlines, and data callouts. |
| `weight` | `'normal' \| 'medium' \| 'semibold' \| 'bold'` |  | `` | Explicit font-weight override. Wins over the selected visual type or heading-level default. |
| `children` | `ReactNode` | ✅ | `` | Heading content. |
| `accessibilityLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` |  | `` | Accessibility level override. When set and different from `level`, applies `aria-level` so the document outline differs from the visual style. |
| `color` | `'primary' \| 'secondary' \| 'disabled' \| 'placeholder' \| 'accent' \| 'inherit'` |  | `'primary'` | Text color. Themes may add custom colors. |
| `display` | `'inline' \| 'block'` |  | `'block'` | Display type. Silently overridden to 'block' when maxLines > 0 or hasCapsize is true. |
| `maxLines` | `number` |  | `0` | Maximum lines before truncation. 0 means no truncation. When set, shows a tooltip on hover if content is truncated. |
| `hasTruncateTooltip` | `boolean \| 'above' \| 'below' \| 'start' \| 'end'` |  | `true` | Controls tooltip behavior for truncated text. true shows the tooltip at the default position, false disables it, or a placement string ('above' \| 'below' \| 'start' \| 'end') sets a specific position. |
| `wordBreak` | `'break-word' \| 'break-all'` |  | `` | Word break behavior when truncating. Defaults to 'break-all' for single-line truncation, 'break-word' otherwise. Without truncation, a token longer than its line (a URL, an ID) wraps (`overflow-wrap: break-word`), so in ordinary flow text does not make the page scroll sideways. Inside a flex row, give the flex child `min-width: 0` so it can shrink. A container you style with `overflow-wrap: anywhere` does not reach this text; Astryx's own containers pass their wrap through. |
| `textWrap` | `'wrap' \| 'nowrap' \| 'balance' \| 'pretty'` |  | `` | Text wrapping behavior. |
| `justify` | `'start' \| 'center' \| 'end'` |  | `'start'` | Text alignment (justification). Uses logical values (start/end) for i18n/RTL compatibility. |
| `hasCapsize` | `boolean` |  | `false` | Enable optical alignment using text-box-trim. Forces block display. |
| `hasStrikethrough` | `boolean` |  | `false` | Apply strikethrough text decoration. |
| `id` | `string` |  | `` | HTML id attribute. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles applied to the heading element. Must be a stylex.create() value: not an inline style object like style={{}}. |
| `className` | `string` |  | `` | CSS class name applied to the heading element. |
| `style` | `React.CSSProperties` |  | `` | Inline styles applied to the heading element. When `maxLines` is above 1, its line clamp replaces any `WebkitLineClamp` in `style`. |
| `ref` | `React.Ref<HTMLHeadingElement>` |  | `` | Ref forwarded to the heading element. |

## Vue 用法

# Heading（语义标题）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Heading/)
> `src/Heading/Heading.tsx`（380 行）+ `src/Heading/index.ts`（34 行）+ `src/Text/text.stylex.ts`（共享样式）
> + `src/Text/Heading.doc.mjs`。一致性报告：[docs/parity/Heading.md](../../../../../docs/parity/Heading.md)。

`level`（1–6）决定语义标签 `h1`–`h6` 与主题字号；`type="display-*"` 可覆盖视觉字号而保留语义标签。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Heading.vue` | SFC：`h1`–`h6` 多态 + 条件截断 tooltip；`@layer astryx-base` 样式 |
| `Heading.types.ts` | `HeadingProps` / `HeadingLevel` / `HeadingType` / `HeadingTypeMap` |
| `Heading.fixtures.ts` | parity:dom 输入，34 条 fixtures |
| `Heading.test.ts` | 11 用例：level→tag、aria-level、非法 level 回退+警告、截断分支 |
| `index.ts` | 导出组件与类型（= 官方 `Heading/index.ts` 导出集合） |

共享模块按官方 import 图从 `../Text/` 引用：`useTruncation` / `useTruncationTooltipInterest` /
`TruncationTooltip.vue`（官方 `Heading.tsx` 即 `import '../Text/*'`）。这一点在
`docs/parity/Heading.md` 登记为「与官方模块图一致」的跨目录私有引用例外。

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `level: 1 \| 2 \| 3 \| 4 \| 5 \| 6`（必填） | `level` | 反射 `data-level`；映射 `levelToTag` h1–h6；非法值回退 h2 并 `useDevWarning` 警告一次 |
| `type?: 'display-1' \| 'display-2' \| 'display-3'`（+ 主题扩展） | `type` | 反射 `data-type`（仅传入时）；display-* 覆盖 level 字号/行高/默认字重 |
| `weight?: TextWeight` | `weight` | 反射 `data-weight`（仅传入时；与 Text 不同，标题官方反射） |
| `accessibilityLevel?: 1..6` | `accessibilityLevel` | 与 `level` 不同时输出 `aria-level`（相同则不输出） |
| `color?: TextColor`（默认 primary） | `color` | 反射 `data-color` |
| `display?: 'inline' \| 'block'`（默认 block） | `display` | 内部修饰类；截断/`hasCapsize` 时静默 block |
| `maxLines` / `hasTruncateTooltip` / `wordBreak` / `textWrap` / `justify` / `hasCapsize` / `hasStrikethrough` | 同名同类型 | 与 Text 同语义；多行截断为**内联 `-webkit-line-clamp`** |
| `children: ReactNode` | **默认插槽** | |
| `ref?: React.Ref<HTMLHeadingElement>` | 组件 `ref` → `el` | `defineExpose({el})` |
| `className` / `style` / `id` / `aria-*` / 原生事件 | attrs 透传 | `inheritAttrs:false` + 官方展开顺序 |

## DOM 契约

```html
<h2 class="astryx-heading astryx-heading--display-block astryx-heading--justify-start"
    data-level="2" data-color="primary">Section</h2>

<h1 class="astryx-heading astryx-heading--display-block astryx-heading--justify-start"
    data-level="1" data-color="primary" data-type="display-1" data-weight="bold">Hero</h1>

<h2 class="astryx-heading astryx-heading--display-block astryx-heading--justify-start"
    aria-level="3" data-level="2" data-color="primary">Sidebar section</h2>
```

官方主题 CSS target：`.astryx-heading[data-level=…]`、`[data-type=…]`、`[data-color=…]`、`[data-weight=…]`。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

与 Text 相同（`Heading` 使用同一套截断/tooltip 模块）：

| 项 | 类型 | 说明 |
| --- | --- | --- |
| 截断 tooltip（`../Text/TruncationTooltip.vue`） | ✅ 已接线（2026-11-25，经 Text 组合 Tooltip/Layer） | — |
| `useTruncation` 自管理 observer | **TEMP-PENDING（G5）** | 语义等价 |
| L3 覆盖不足 | 工具限制 | `Heading.json` spec 无本地 `styleKeys`（样式来自 `importedStyleModules: Text.json/utils.json/hooks.json`）；parity:css 标 ⚠️ 覆盖不足，属工具限制非实现缺陷。见 parity 文档 |
| 非法 level 的警告时机 | Vue 语义 | 官方 `useDevWarning` 在 effect 中警告 → Vue `useDevWarning` 在 `onMounted`/依赖变化后判定；SSR 不警告（与官方 SSR 一致） |

## 示例

```vue
<script setup lang="ts">
import {Heading} from '@syntrofic/core/Heading';
</script>

<template>
  <Heading :level="1">Page title</Heading>
  <Heading :level="2">Section</Heading>
  <!-- 视觉层级与文档大纲分离 -->
  <Heading :level="2" :accessibility-level="3">Sidebar section</Heading>
  <!-- display 级视觉，仍输出 h1 -->
  <Heading :level="1" type="display-1">Hero title</Heading>
  <Heading :level="2" :max-lines="1">Very long section title…</Heading>
  <Heading :level="3" color="secondary">Muted heading</Heading>
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Heading/Heading.test.ts   # 11 passed
node scripts/parity/parity-dom.mjs Heading   # fixtures ✅ 34 / ❌ 0
node scripts/parity/parity-css.mjs Heading   # ⚠️ 覆盖不足（共享 style 模块，见 parity 文档）
```

## 一致性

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
| `../Text/useTruncation.ts` | **sharedResizeObserver / sharedMutationObserver** | **TEMP-PENDING（G5）**：自管理 observer，算法逐行一致 | G5 共享工具就位后替换 |
| `../Text/textClampContext.ts` | Layer/layerScopedContext | **TEMP-PENDING（G12）**：普通 InjectionKey | Heading 不读取该 context，仅受 Text 侧影响 |

## 未覆盖

- 截断 tooltip 的 L5 视觉（定位翻转/碰撞检测）未做像素回归；L2 只比较 SSR 首帧，交互由 Text 单测覆盖。
- 非法 `level` 的「每实例只警告一次」在生产构建下的行为（依赖 bundler 替换 `process.env.NODE_ENV`）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。