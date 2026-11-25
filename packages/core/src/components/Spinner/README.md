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

`useAnnounceRenderedText` 的独立 Spinner 播报与内部所有者静音模式仍未移植。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Spinner  # 23/23 ✅
node scripts/parity/parity-dom.mjs Spinner                         # 17/17 ✅
node scripts/parity/parity-css.mjs Spinner                         # keys 21 · ✅21 · ❌0
```
