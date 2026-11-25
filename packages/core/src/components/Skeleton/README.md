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
| `ref` | `defineExpose({el})` | 指向占位根元素 |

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
