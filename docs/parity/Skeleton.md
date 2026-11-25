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
