# Skeleton

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Feedback & Status / Skeleton · 官方源码 `Skeleton`（265 行）

An animated shimmer placeholder that previews the shape of content while it loads. Use it to build loading screens that match the layout of the real content. For content with unknown dimensions, use Spinner instead.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `width` | `number \| string` |  | `'100%'` | Width in pixels (number) or CSS value (string). |
| `height` | `number \| string` |  | `'100%'` | Height in pixels (number) or CSS value (string). |
| `radius` | `'none' \| 0 \| 1 \| 2 \| 3 \| 4 \| 'rounded'` |  | `3` | Border radius using design token scale. Use none for sharp corners, rounded for fully rounded (avatars, pills, circles). |
| `index` | `number` |  | `0` | Index for staggered animation timing. For element at index n, animation starts at DELAY_TIME + (STAGGER_TIME × n). |

**关键词**：`skeleton`、`placeholder`、`loading`、`shimmer`、`pulse`、`loader`、`bone`、`ghost`、`preloader`

## Vue 用法

# Skeleton（加载占位块）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Skeleton/Skeleton.tsx)
> `src/Skeleton/Skeleton.tsx`（265 行）+ `Skeleton.doc.mjs` + `index.ts`。
> 一致性报告：[docs/parity/Skeleton.md](../../../../../docs/parity/Skeleton.md)。

一个脉冲加载占位块：尺寸/圆角可配，`index` 用于多个骨架屏的交错波浪动画。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Skeleton.vue` | SFC：模板 + `script setup lang="ts"` + 非 scoped `<style>` |
| `Skeleton.types.ts` | `SkeletonRadius` / `SkeletonProps` |
| `Skeleton.fixtures.ts` | 12 条 fixtures（默认 + 7 圆角刻度 + 尺寸/交错） |
| `Skeleton.test.ts` | 17 个用例：SSR / 内联变量 / 圆角 / xstyle / keyframes 契约 |
| `index.ts` | 导出组件与类型 |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `width?: number \| string`（默认 `'100%'`） | `width` | 数字 → px，字符串原样；内联 CSS 变量 |
| `height?: number \| string`（默认 `'100%'`） | `height` | 同上 |
| `radius?: 'none' \| 0 \| 1 \| 2 \| 3 \| 4 \| 'rounded'`（默认 3） | `radius` | 内部修饰类 `astryx-skeleton--radius-*`（官方**不**反射 data-*） |
| `index?: number`（默认 0） | `index` | 动画延迟 = `1000 + 100 × index` ms |
| `data-testid` | attrs 透传 | 官方 prop，Vue 走 attrs |
| `xstyle` | `xstyle` | 合并进根元素内联样式 |
| `ref` | 模板 ref / `$el` | 单根 |

## DOM 契约（与官方 SSR 逐字符一致）

```html
<div aria-hidden="true" class="astryx-skeleton astryx-skeleton--radius-3"
     style="--astryx-skeleton-width:100%;--astryx-skeleton-height:100%;--astryx-skeleton-animation-delay:1000ms"></div>
```

- 官方 `dynamicStyles.dimensions/animationDelay` 编译为「类规则 + 内联 CSS 变量」（ADR-4），
  Vue 版同样内联三个变量，`width/height/animation-delay` 声明留在 `@layer astryx-base` 的类规则里；
- `aria-hidden="true"`：纯装饰占位块，不进入无障碍树；
- 动画 `skeleton-fade`：0.25 → 0.925 十级阶梯 + 0.01% 斜坡（逐帧照抄，Safari 可合成器动画）。

## 已登记偏差

1. 变量名可读化：官方 StyleX 哈希变量 → `--astryx-skeleton-*`（ADR-4，parity:css 记 ⚠️）。
2. 圆角用内部修饰类而非 `data-*`（官方 `themeProps('skeleton')` 无 data 面，与主题契约一致）。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Skeleton   # 17/17 ✅
node scripts/parity/parity-dom.mjs Skeleton                          # 12/12 ✅
node scripts/parity/parity-css.mjs Skeleton                          # keys 11 · ✅9 · ⚠️2（ADR-4）· ❌0
```

## 一致性

# Skeleton 一致性报告

- 官方来源：`packages/core/src/Skeleton/Skeleton.tsx`（265 行）+ `Skeleton.doc.mjs` + `index.ts`
- Vue 实现：`packages/core/src/components/Skeleton/`
- 结论：**DOM ✅ / 样式 ✅（2 条 ADR-4 已批准 ⚠️）/ 行为 ✅**
- 覆盖：`Skeleton.fixtures.ts` 12 条；默认值、7 个圆角刻度（none/0/1/2/3/4/rounded）、数字/字符串尺寸、index 交错
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs Skeleton` → fixtures ✅ 12 / ❌ 0
  - `node scripts/parity/parity-css.mjs Skeleton` → keys 11 · ✅ 9 · ⚠️ 2 · ❌ 0 · 多余属性 0
  - `node_modules/.bin/vitest run packages/core/src/components/Skeleton` → 17/17 ✅

## DOM 一致性

```html
<div aria-hidden="true" class="astryx-skeleton" style="--astryx-skeleton-width:100%;--astryx-skeleton-height:100%;--astryx-skeleton-animation-delay:1000ms"></div>
```

- 官方 SSR 的 3 个内联 CSS 变量在 Vue 侧同名数量/值一一对应；`aria-hidden` ✅；无 `data-*` ✅
- 数字尺寸补 px（200 → 200px）、字符串原样（'1rem'）；index=n → 延迟 `(1000+100n)ms` ✅

## 样式映射（逐条照抄官方 `stylex.create`）

| 官方位置 | 声明 |
| --- | --- |
| `styles.root` | `background-color: var(--color-skeleton)`、`opacity: 0.25`；`prefers-contrast: more` → `color-mix(in srgb, var(--color-skeleton), var(--color-text-primary) 30%)`；`forced-colors` → `GrayText` + `opacity: 1` |
| `styles.animate` | `alternate` + `var(--_astryx-pre-tempo-duration-medium-max, var(--duration-medium-max))` + `infinite` + `linear`；`prefers-reduced-motion` → `animation-name: none` |
| `radiusStyles` | none → 0；0/1/2/3/4/rounded → `--radius-none/inner/element/container/full` |
| `dynamicStyles` | width/height/animation-delay 走「类规则 + 内联变量」 |
| `skeletonFade` | 0.25 → 0.325 → 0.4 → 0.475 → 0.55 → 0.625 → 0.7 → 0.775 → 0.85 → 0.925，每级 0.01% 斜坡（逐帧照抄） |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 动态变量名 `--astryx-skeleton-*`（官方哈希 `--x-*`） | ADR-4 动态样式形态镜像 + 可读化 | parity:css 对 dimensions/animationDelay 记 ⚠️（已批准模式），行为等价 |
| 圆角用内部修饰类 `astryx-skeleton--radius-*` | 官方无 data-* 反射 | 主题不能按 radius 选择；与官方一致（官方只有哈希类） |

## 未覆盖 / 后续

- 无。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。