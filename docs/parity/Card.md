# Card 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的 `packages/core/src/Card/Card.tsx`（366 行）
  + `Card.doc.mjs` + `index.ts`；容器机制来自 `src/Layout/container.stylex.ts`、
  `containerBlockBleed.stylex.ts`、`containerCorners.stylex.ts`、`padding.stylex.ts`
- Vue 实现：`packages/core/src/components/Card/`
  （`Card.vue` / `Card.types.ts` / `Card.fixtures.ts` / `Card.test.ts` / `container.css` /
  `index.ts` / `README.md`）
- **结论：DOM ✅ / 样式 ✅（1 条 ⚠️ 已解释：动态 sizing 的 CSS 变量间接）/ 行为 ✅**
- 覆盖：fixtures **38** 条；`variant` 全部 14 个值、`elevation` 全部 4 个值、
  `padding` 全部 11 个 spacing step、sizing 的 4 个属性（数字 → px / 字符串原样 / `auto` /
  组合）、固定高度 scrollable 分支、调用方 class/data-* 透传、嵌套插槽元素。
  组件单测 36 例（SSR 结构 + 枚举 + 内边距机制 + sizing + attrs/xstyle + 样式契约）。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs Card
#   Card（38 fixtures）→ fixtures ✅ 38 / ❌ 0

node scripts/parity/parity-css.mjs Card
#   keys 22 · ✅ 21 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/Card
#   36 passed
```

L3 数据源：`docs/specs/css/Card.json`（`syntrofic/css-spec@1`，取顶层 `styleKeys`）；
官方 imports 的共享模块（`theme.json`、`Layout.json`）中的声明属性计入「允许的额外属性」，
因此 `container.css` 里的容器机制不参与本组件的声明级比对（parity:css 只扫描 `.vue`）。

`parity:dom` 的比较内容：标签层级 / 文本 / 全部属性（`data-*`、`aria-*`、`role`、`tabindex`…）/
稳定类 `.astryx-*` / 归一化 style 声明；忽略官方 StyleX 哈希类、内部结构类、
React 19 注入的 `<link rel="preload">`、React/Vue 注释节点、空白差异。

## style key 明细（22 个）

| style key | 声明数 | 结果 |
| --- | --- | --- |
| `card`（radius 变量组/borderRadius/minWidth/overflow/boxShadow） | 13 | ✅ |
| `withBorder`（边框 + 4 条内边距 calc） | 7 | ✅ |
| `corners`（`--_container-host-radius*` 9 条） | 9 | ✅ |
| `scrollable`（overflow auto） | 1 | ✅ |
| `default` / `transparent` / `muted` / `blue` / `cyan` / `gray` / `green` / `orange` / `pink` / `purple` / `red` / `teal` / `yellow` | 各 1 | ✅ ×13 |
| `none` / `low` / `med` / `high`（`--_card-elevation`） | 各 1 | ✅ ×4 |
| `sizing`（dynamic：width/height/maxWidth/minHeight） | 4 | ⚠️ 见下 |

### ⚠️ 明细：`sizing`（dynamic style）

官方：

```ts
const dynamicStyles = stylex.create({
  sizing: (width, height, maxWidth, minHeight) => ({width, height, maxWidth, minHeight}),
});
```

编译产物是「原子类 `width: var(--x-width)` 等 + 元素内联变量」。Vue 版按 ADR-4 用
「可读变量 `--astryx-card-width` 等 + `@layer astryx-base` 类规则」；parity:dom 已验证
38 条 fixtures（含 4 个 sizing 属性与组合）的归一化 style 声明完全一致。
parity-css 对「源码层动态值 → `var(--astryx-*)`」判定为 ⚠️（已批准模式），非缺陷。

## 已登记偏差

1. **sizing 的 CSS 变量名**：官方 `--x-width` / `--x-height` / `--x-maxWidth` / `--x-minHeight`
   （StyleX 哈希，无稳定契约）→ 我们 `--astryx-card-*`（ADR-4）。DOM 归一化只比较变量值
   （名字忽略），visually 等价；实测 38 条 fixtures 的 style 声明一致。⚠️ 已解释（见上）。
2. **独立 CSS 文件 `container.css`**：官方 Card 的容器 padding/圆角/出血声明来自共享
   `Layout/*.stylex.ts`，不在 `src/Card/` 自身声明集里。Vue 版放独立 CSS（由 `index.ts`
   引入），与 Section/container.css 同一策略；共享 Layout container 模块补齐后应迁移。
   因为这些声明不在 `.vue` 内，parity:css 不比较它们（不影响 ✅）。
3. **内部类**：`astryx-card--padding-theme` / `--padding-<step>` / `--scrollable` /
   `__width|__height|__max-width|__min-height` 是实现细节，parity 归一化忽略；稳定契约是
   `astryx-card` + `data-variant` + `data-elevation`（逐字符一致）。
4. **`xstyle` 语义**：官方 StyleXStyles（支持条件键）→ 普通 CSS 对象/数组（ADR-5 全局偏差）。
5. **`ref` 转发**：官方 `React.Ref<HTMLDivElement>` → `defineExpose({el})`（单根组件，
   `$el` 亦可获得根元素）。
6. **无复合子组件**：官方 0.7.17 `src/Card/index.ts` 只导出 `Card`（+ 类型）；没有
   `CardHeader` / `CardBody` / `CardFooter`。header/content/footer 由 Layout 家族承担，
   本模块不凭空添加命名空间挂载（保持官方 API 形状）。

## 未覆盖 / 后续

- **`LayoutContainerScope` 上下文**（卡片向内部 Layout 提供 `container="card"`）：Layout 结构
  组件批次未完成。Card 不渲染额外 DOM，SSR 输出与官方一致；上下文接线随 Layout 移植补齐。
- **L5 视觉**：真实浏览器中的圆角裁剪、全出血子元素（Table/Divider）的圆角/出血补偿、
  海拔 `--_card-elevation` 与 `--_card-ring` 的阴影叠加。
- **主题层 L4**：`--astryx-card-padding*` 覆盖（neutral 主题把 padding 改成 spacing-3）与
  `data-variant` 主题规则的快照验证；DOM/声明契约已就绪。
- **`CardVariantMap` 模块增强**：类型可扩展；未知变体不画背景（等待主题规则），与官方一致。

## 备注（供 Lead / 工具链）

- `parity:css` 的 `sizing` ⚠️ 与其它已移植组件（Center / Section / ScrollableArea 等）同形，
  属 ADR-4 已批准模式，无需特殊处理。
- Card 的 `padding` 与 `container.css` 的类名/变量集是 11 个 step × 8 条声明 + 主题默认链；
  官方 `SpacingStep` 不含 7/9/11/12，本实现只提供 11 个 step（与 prop 类型一致）。
