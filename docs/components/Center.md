# Center

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：Layout / Layout · 官方源码 `Center`（251 行）

Center aligns content to the middle of its container. Use it for empty states, loading screens, login forms, or any content that should sit in the center of the available space.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `axis` | `'both' \| 'horizontal' \| 'vertical'` |  | `'both'` | Which Center mode to use. In horizontal writing, "horizontal" centers the flex main/inline axis and "vertical" centers the cross/block axis. In vertical writing, current single-axis behavior follows those logical flex axes rather than the physical names; "both" still centers both axes. |
| `width` | `SizeValue` |  | `` | Container width (px or CSS value). |
| `height` | `SizeValue` |  | `` | Container height (px or CSS value). |
| `maxWidth` | `SizeValue` |  | `` | Maximum container width (px or CSS value). |
| `minHeight` | `SizeValue` |  | `` | Minimum container height (px or CSS value). |
| `padding` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Inner padding on all sides, using the spacing scale (0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10). Matches the padding prop on Stack, Card, LayoutContent, and LayoutPanel. Pass as a JSX number expression e.g. padding={3}. |
| `paddingInline` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Logical inline-axis padding, using the spacing scale. Overrides padding on the inline axis when both are set. |
| `paddingInlineStart` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Logical inline-start padding, using the spacing scale. Its resolved physical edge depends on writing mode and direction. Overrides paddingInline and padding on that edge only. |
| `paddingInlineEnd` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Logical inline-end padding, using the spacing scale. Its resolved physical edge depends on writing mode and direction. Overrides paddingInline and padding on that edge only. |
| `paddingBlock` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Logical block-axis padding, using the spacing scale. Overrides padding on the block axis when both are set. |
| `paddingBlockStart` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Logical block-start padding, using the spacing scale. Its resolved physical edge depends on writing mode. Overrides paddingBlock and padding on that edge only. |
| `paddingBlockEnd` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Logical block-end padding, using the spacing scale. Its resolved physical edge depends on writing mode. Overrides paddingBlock and padding on that edge only. |
| `isInline` | `boolean` |  | `false` | Use inline-flex (useful for text/icons). |
| `children` | `ReactNode` |  | `` | Content to center. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`center`、`centered`、`centering`、`align`、`alignment`、`justify`、`flexbox`、`middle`

## Vue 用法

# Center

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Center/Center.tsx`（251 行）+ `Center/index.ts` + `Center.doc.mjs`
- Vue 实现：`packages/core/src/components/Center/`

## DOM 契约（与官方 SSR 逐字符核对）

```html
<!-- <Center> -->
<div class="astryx-center x78zum5 x6s0dn4 xl56j7k" data-axis="both">…</div>
<!-- <Center axis="vertical" width={300} maxWidth="80ch"> -->
<div class="astryx-center …" data-axis="vertical" style="--x-width:300px;--x-maxWidth:80ch">…</div>
```

| 属性 | 来自 | 说明 |
| --- | --- | --- |
| `class="astryx-center"` | `themeProps('center', {axis})` | 稳定类名 |
| `data-axis` | 同上 | **总是输出**，默认 `both` |
| `style` 内联 CSS 变量 | 官方 `dynamicStyles.sizing` | 官方变量名 `--x-width`/`--x-height`/`--x-maxWidth`/`--x-minHeight`；Vue 版按 ADR-4 用可读名 `--astryx-center-width` 等，**逐属性只在给定值时输出**（与官方 StyleX 行为一致） |
| `data-*` / `id` / `role` / `aria-*` / 事件 | 调用方 attrs | 透传 |

**不反射**：`isInline`、`padding*`、尺寸（官方用原子类/动态类，Vue 用内部类）。

## API 映射

props 与官方同名同类型，默认值一致：`axis='both'`、`isInline=false`。官方 Center 不接受 `as`，根固定 `div`。

| 官方 | Vue | 备注 |
| --- | --- | --- |
| `children` | 默认插槽 | |
| `ref` | `defineExpose({el})` | 根 DOM 元素 |
| `className`/`style`/`id`/`role`/`aria-*`/`data-*`/事件 | attrs 透传 | ADR-5 |
| `xstyle` | 普通 CSS 对象/数组 | 内联顺序：动态变量 → `xstyle` → 调用方 `style`（后者覆盖，与官方 `mergeProps` 顺序一致） |

`axis` 语义（横向书写）：`both` 两轴居中；`horizontal` 仅 justifyContent；`vertical` 仅 alignItems。
纵向书写时仍跟随逻辑 flex 轴（官方注释明确，未按物理轴改名）。

## 样式实现

| 官方（`Center.tsx`） | 我们的选择器 | 声明 |
| --- | --- | --- |
| `styles.base` | `.astryx-center` | `display: flex` |
| `styles.inline` | `.astryx-center__inline`（`isInline`） | `display: inline-flex` |
| `styles.alignItemsCenter` | `.astryx-center[data-axis='both'\|'vertical']` | `align-items: center` |
| `styles.justifyContentCenter` | `.astryx-center[data-axis='both'\|'horizontal']` | `justify-content: center` |
| `dynamicStyles.sizing`（动态） | `.astryx-center__width/__height/__max-width/__min-height` + 内联 `--astryx-center-*` | `width: var(--astryx-center-width)` 等（ADR-4） |
| padding（4 个 per-edge 集合） | `.astryx-layout__padding-*-<step>` | 见 [`../Layout/README.md`](../Layout/README.md) |

尺寸换算：数字 → `${n}px`，字符串原样（官方 `dynamicStyles.sizing` 的 `SizeValue` 语义）。
逐属性条件化类：官方 StyleX 动态样式为 null 的属性不输出类（dist SSR 核对：默认 Center 无动态类），
Vue 版同样只在 prop 非 null 时挂对应内部类，避免祖先同名变量串扰。

## 偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 动态尺寸用可读 CSS 变量 `--astryx-center-*`（官方为 `--x-width` 等） | ADR-4（可读变量名） | 等价；可被无层消费者 CSS 覆写 |
| `xstyle` 为普通 CSS 对象 | ADR-5 | 语义等价 |
| `ref` 用 `defineExpose({el})` | ADR-5 | `ref.value.el` |

## 示例

```vue
<Center width={300} height={200}>
  <Card padding={4}>Centered</Card>
</Center>

<Center axis="vertical" minHeight="60vh" padding={4}>
  <Spinner />
  <Text>Loading…</Text>
</Center>

<Center isInline paddingInline={2}>↔</Center>
```

## 一致性

# Center 一致性报告

- 官方来源：`packages/core/src/Center/Center.tsx`（251 行）+ `src/Center/index.ts` + `src/Center/Center.doc.mjs`
- Vue 实现：`packages/core/src/components/Center/`
- 结论：**DOM ✅ / 样式 ✅（1 ⚠️：ADR-4 动态样式间接，已批准模式）/ 行为 ✅**
- 覆盖：`Center.fixtures.ts` 16 条；variants：axis 3 值、isInline、width/height/maxWidth/minHeight（数字与字符串、单独与组合）、padding 四边解析与边覆盖、vertical-sized 组合
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs Center` → fixtures 16/16 ✅
  - `node scripts/parity/parity-css.mjs Center` → keys 5 · ✅ 4 · ⚠️ 1（`sizing` 动态样式）· ❌ 0 · 多余属性 0
  - `node_modules/.bin/vitest run packages/core/src/components/Center/Center.test.ts` → 8/8 ✅

## DOM 一致性

```html
<div class="astryx-center …" data-axis="both">…</div>
<div class="astryx-center …" data-axis="vertical" style="--x-width:300px;--x-maxWidth:80ch">…</div>
```

- 稳定类 `astryx-center` ✅；`data-axis` 总是输出（默认 `both`）✅
- 尺寸：官方 StyleX 动态样式（逐属性类 + 内联 CSS 变量）；Vue 版为逐属性内部类 + 内联
  `--astryx-center-width|height|max-width|min-height`（ADR-4 可读变量名）✅
- **逐属性条件化**：官方 StyleX 在某属性为 null 时不输出该属性动态类（dist SSR 核对：默认 Center 无动态类），
  Vue 版同样只在 prop 非 null 时挂类，避免祖先同名变量串扰 ✅
- 调用方 attrs（id/role/aria-*/data-*/事件/class/style）透传；无尺寸 prop 时不输出 `style` 属性 ✅

## 样式映射（官方 style key → 我们的选择器）

| 官方 | 选择器 | 声明 |
| --- | --- | --- |
| `styles.base` | `.astryx-center` | `display: flex` |
| `styles.inline` | `.astryx-center__inline` | `display: inline-flex` |
| `styles.alignItemsCenter` | `.astryx-center[data-axis='both'\|'vertical']` | `align-items: center` |
| `styles.justifyContentCenter` | `.astryx-center[data-axis='both'\|'horizontal']` | `justify-content: center` |
| `dynamicStyles.sizing` | `.astryx-center__width/__height/__max-width/__min-height` | `width/height/max-width/min-height: var(--astryx-center-*)` |
| padding 4 个 per-edge 集合 | `.astryx-layout__padding-*-<step>` | 共享 Layout 模块（`0→--spacing-0` … `10→--spacing-10`，逐项核对） |

内联样式覆盖顺序（官方 `mergeProps(themeProps, stylex.props(…dynamic, xstyle), className, style)`）：
动态变量 → `xstyle` → 调用方 `style`。

## ⚠️ 说明（`sizing` 动态样式）

`parity:css` 对官方 `dynamicStyles.sizing(width,height,maxWidth,minHeight)` 的动态值无法在源码层求值，
Vue 侧对应 `var(--astryx-center-*)` 类规则——这是 ADR-4 **已批准模式**（工具已按 `${prop}: 官方动态值
${param} → var(--astryx-*)（已批准模式）` 报告 ⚠️）。声明属性集合（width/height/max-width/min-height）
与官方一致，无缺失/多余。

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 动态尺寸变量名 `--astryx-center-*`（官方 `--x-width` 等） | ADR-4（可读变量名） | 等价；消费者可用无层 CSS 覆写 |
| `xstyle` 为普通 CSS 对象 | ADR-5 | 语义等价 |
| `ref` 为 `defineExpose({el})` | ADR-5 | `ref.value.el` |

## 未覆盖 / 后续

- 无。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。