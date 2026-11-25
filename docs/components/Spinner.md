# Spinner

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Feedback & Status / Spinner · 官方源码 `Spinner`（766 行）

An animated loading indicator for processes with unknown duration, such as data fetching or form submission. Supports visible labels, multiple sizes, and a dark background variant. For content with known dimensions, use Skeleton instead.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `'sm' \| 'md' \| 'lg' \| 'xl'` |  | `'md'` | Spinner size: ring diameter (10px, 14px, 18px, 28px). |
| `shade` | `'default' \| 'onMedia' \| 'subtle' \| 'inherit'` |  | `'default'` | Color shade for light or dark backgrounds. |
| `label` | `ReactNode` |  | `` | Visible content below the spinner. A string label names the indicator through aria-labelledby. |
| `aria-label` | `string` |  | `'Loading'` | Accessible name for screen readers. Defaults to label (if string) or a translated "Loading" from the i18n catalog. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`spinner`、`loader`、`loading`、`circular`、`progress`、`spin`、`activity`、`busy`、`indeterminate`、`circularprogress`

## Vue 用法

# Spinner（加载指示环）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Spinner/Spinner.tsx)
> `src/Spinner/Spinner.tsx`（766 行）+ `spinnerRotor.ts` + `SpinnerOwnerContext.ts` + `index.ts`。
> 一致性报告：[docs/parity/Spinner.md](../../../../../docs/parity/Spinner.md)。

**被 Button 等组件复用**：Button 的 loading 状态应 import `{Spinner} from '../Spinner'`，
而不是内联 spinner 样式（见下方「复用接口」）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Spinner.vue` | SFC + `<style>`（`@layer astryx-base`） |
| `Spinner.types.ts` | `SpinnerSize` / `SpinnerShade` / `SpinnerProps` |
| `Spinner.fixtures.ts` | 17 条 fixtures（4 尺寸 × 4 色调代表组合 / label / aria / class） |
| `Spinner.test.ts` | 23 个用例（几何 / 色调 / 命名 / 复用接口 / keyframes） |
| `index.ts` | 导出组件与类型 |

## 复用接口（给 Button 等组合组件）

```ts
import {Spinner} from '../Spinner';
// 官方 Button 内用法：
// <Spinner size="sm" shade="onMedia" aria-hidden="true" />
```

- props：`size`（`'sm'|'md'|'lg'|'xl'`，默认 `md`）、`shade`（`'default'|'onMedia'|'subtle'|'inherit'`，默认 `default`）、
  `label?: string`（可见标签；富内容用 `label` 插槽）、`ariaLabel`（模板写 `aria-label="…"` 自动匹配）、`xstyle`；
- DOM：`role="progressbar"` + `aria-label`（或 `aria-labelledby` 指向可见 Text）；
  根元素 `class="astryx-spinner"` + `data-size` / `data-shade`；无标签时根就是 `<span>`，
  有标签时根是 `<div>` wrapper + 内层 progressbar `<span>` + Text 标签；
- 不依赖 Button / Tooltip（可被任意组件 import）；盒尺寸为内联 `width/height: var(--_spinner-box-size, …)`。

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `size?: 'sm'|'md'|'lg'|'xl'`（默认 md） | `size` | 反射 `data-size`；公开变量 `--spinner-diameter/-stroke-width/-arc-fraction` |
| `shade?: 'default'|'onMedia'|'subtle'|'inherit'`（默认 default） | `shade` | 反射 `data-shade`；公开变量 `--spinner-color/-track-color` |
| `label?: ReactNode` | `label?: string` + **`label` 插槽** | 字符串标签用 Text 渲染并以 `aria-labelledby` 命名 |
| `aria-label` | `ariaLabel`（模板 `aria-label` 自动匹配） | 显式 aria-label > 字符串 label > "Loading" |
| `data-testid` | attrs 透传 | — |
| `xstyle` | `xstyle` | 合并进根元素内联样式 |

## DOM / 样式契约

- 几何：描边环直径/描边宽度来自公开变量，经私有变量落到 `calc()`：
  `--_spinner-box-size: calc(var(--_spinner-ring-diameter) + var(--_spinner-ring-stroke) * 2)`；
- 环由「轨道 SVG + 旋转转子 SVG」叠在同一个 grid cell；`r` / `stroke-width` / `stroke-dasharray` 均照抄官方属性值；
- 动画 `@keyframes spinner-rotation`：0deg → 36000deg（100 圈一次迭代），compositor 旋转；
  reduced-motion 减速但不停（`calc(3s * 100)`）；
- 轨道透明度按 shade：1 / 1 / `0.30196078431372547` / `0.3`。

## 已登记偏差

1. `useThemeIndicator('spinner')`（主题绘制 spinner）未移植：`.astryx-spinner__theme-spinner` 规则保留官方声明，
   当前不渲染主题指示器；登记在 parity 文档。
2. i18n 已接线：兜底文案 = `t('@astryx.spinner.loading')` = "Loading"（`Spinner.generated` 英文回退）。
3. `useAnnounceRenderedText` 播报、`syncRotationPhase`（把多个环对齐到 document timeline）未移植；
   视觉/动画等价，多环相位对齐差异（旋转相位）无功能影响。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Spinner  # 23/23 ✅
node scripts/parity/parity-dom.mjs Spinner                         # 17/17 ✅
node scripts/parity/parity-css.mjs Spinner                         # keys 21 · ✅21 · ❌0
```

## 一致性

# Spinner 一致性报告

- 官方来源：`packages/core/src/Spinner/Spinner.tsx`（766 行）+ `spinnerRotor.ts` + `SpinnerOwnerContext.ts` + `index.ts`
- Vue 实现：`packages/core/src/components/Spinner/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（旋转动画逐帧照抄）**
- 覆盖：`Spinner.fixtures.ts` 17 条；4 尺寸 × 4 色调代表组合、字符串 label（Text + aria-labelledby）、显式 aria-label、aria-hidden 组合、data-testid、className
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs Spinner` → fixtures ✅ 17 / ❌ 0
  - `node scripts/parity/parity-css.mjs Spinner` → keys 21 · ✅ 21 · ⚠️ 0 · ❌ 0
  - `node_modules/.bin/vitest run packages/core/src/components/Spinner` → 23/23 ✅

## 复用（Button 等组件）

Spinner 不依赖 Button/Tooltip，可安全 `import {Spinner} from '../Spinner'`。
官方 Button 的 loading 状态即组合 `<Spinner size="sm" shade="inherit" />`（Button 内部还带
`aria-hidden` 包裹层），Button 的 parity:css 也已因不再内联 spinner 样式而恢复。导出的 props/DOM 见 README。

## DOM 一致性

```html
<span role="progressbar" aria-label="Loading" class="astryx-spinner" data-size="md" data-shade="default"
      style="width:var(--_spinner-box-size, 20px);height:var(--_spinner-box-size, 20px)">
  <svg width="0" height="0" aria-hidden="true">…track circle…</svg>
  <span aria-hidden="true">…rotor svg + arc circle…</span>
</span>
```

- 4 尺寸：r = 5/7/9/14、stroke-width = 2/3/3/4、盒 = 14/20/24/36px（内联 var 兜底值逐项）✅
- `stroke-dasharray` 精确复刻官方 `π·d·0.375` 浮点值 ✅
- label 分支：外层 wrapper 是主题 target（`data-size`/`data-shade` + 公开变量），
  内层 progressbar 用 `aria-labelledby` 指向 Text 的 id（Vue `useId` 与 React 不同，parity 归一化）✅
- 尺寸/色调 data-* 逐字符反射；`--spinner-*` 公开变量按官方 sizeStyles/shadeStyles 声明 ✅

## 样式映射（逐条照抄官方 `stylex.create` + `sizeStyles` + `shadeStyles` + `trackOpacityStyles` + `spinnerRotorStyles`）

| 官方 key | 要点 |
| --- | --- |
| `themeSpinner` | 主题指示器（display block / grid-area 1/1 / 100%×100%）；useThemeIndicator 未移植，规则保留 |
| `wrapper` | inline-flex 列 + `gap: var(--spacing-2)` |
| `spinner` | inline-grid / place-items center / 3 个私有 calc 变量 / `flex-shrink: 0` |
| `ring` / `rotor` / `circle` / `arc` / `track` | 逐条声明；`r`、`stroke-width`、`stroke-dasharray` 用 `calc(var(--_spinner-ring-*))` |
| `sm/md/lg/xl` | `--spinner-diameter` / `--spinner-stroke-width` / `--spinner-arc-fraction` |
| `shadeStyles.*` | 4 组 `--spinner-color` / `--spinner-track-color`（含 `currentColor`） |
| `trackOpacityStyles.*` | 1 / 1 / `0.30196078431372547` / `0.3` |
| `spinnerRotorStyles.turn` | will-change + 时长 `calc(var(--_astryx-pre-tempo-duration-slow-min, var(--duration-slow-min)) * 100)` + infinite + linear；reduced-motion `calc(3s * 100)` |
| keyframes | `spinner-rotation`：0% rotate(0deg) → 100% rotate(36000deg)（逐帧照抄） |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| `useThemeIndicator('spinner')` 未移植 | Indicator/主题指示器子系统未移植 | 主题无法用自定义 spinner 画面替换 SVG 环；官方 CSS 规则已保留，后续接入 |
| i18n 已接线 | `registerEnglishFallback(Spinner.generated)` + `useComponentTranslator()`；兜底文案 = `t('@astryx.spinner.loading')` = "Loading" | 有 Provider 时本地化；无 Provider 时英文回退（DOM 不变） |
| `syncRotationPhase` 未移植 | 依赖 sharedRealm/Web Animations | 多个 Spinner 的旋转相位不对齐（视觉细节，不影响功能） |
| `useAnnounceRenderedText` 未移植 | 依赖播报子系统 | 常驻 Spinner 不额外播报（role=progressbar 仍可被读屏发现） |
| 内部类 `astryx-spinner__*` | ADR-1 | 不承诺稳定 |

## 未覆盖 / 后续

- 主题指示器渲染（待 `useThemeIndicator`/Indicator 移植后接入）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。