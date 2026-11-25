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
