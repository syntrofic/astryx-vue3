# Overlay

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Overlay / Overlay · 官方源码 `Overlay`（734 行）

Overlay layers action or supporting content over media, cards, video, or other bounded surfaces with an optional scrim and reveal behavior. Host attributes and DOM handlers (id, data-*, aria-*) reach the root element.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `content` | `ReactNode` | ✅ | `` | Content rendered inside the overlay scrim. |
| `children` | `ReactNode` |  | `` | Base content such as an image, video, card, or media surface that the overlay sits on top of. |
| `showOn` | `'hover' \| 'always' \| 'focus' \| 'hover-or-focus'` |  | `'always'` | Visibility trigger. Hover mode also reveals on focus for keyboard accessibility; hover-or-focus is an alias for hover. |
| `isOpen` | `boolean` |  | `` | Controlled visibility override. When set, this takes precedence over showOn and touch toggle behavior. |
| `scrim` | `'dark' \| 'light' \| false` |  | `'dark'` | Scrim background mode. Set to false to render overlay content without a scrim background. |
| `position` | `'fill' \| 'bottom' \| 'top'` |  | `'fill'` | Where the scrim appears within the base surface. |
| `align` | `'start' \| 'center' \| 'end'` |  | `'end'` | Alignment of the overlay content within the scrim. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |
| `className` | `string` |  | `` | CSS class name(s) appended to the root element. Prefer xstyle for styling when possible. |
| `style` | `React.CSSProperties` |  | `` | Inline styles applied to the root element. Prefer xstyle for design-system styling. |
| `ref` | `Ref<HTMLDivElement>` |  | `` | Ref forwarded to the overlay root element. |

**关键词**：`overlay`、`scrim`、`media`、`hover`、`focus`、`image`、`card`

## Vue 用法

# Overlay — 媒体内容上的遮罩层

- 官方来源：`src/Overlay/Overlay.tsx`（147 行）+ `OverlayScrim.tsx`（295 行）+
  `useOverlay.tsx`（243 行）+ `overlay.markers.stylex.ts`
- Vue 实现：`packages/core/src/components/Overlay/`

## API 映射

| 官方 | Vue |
| --- | --- |
| `children` | 默认插槽 |
| `content`（ReactNode） | `content` prop（可序列化文本，fixtures 用）或 `content` 具名插槽 |
| `showOn` / `isOpen` / `scrim` / `position` / `align` | 同名 props（`showOn` 默认 `'always'`，`scrim` 默认 `'dark'`） |
| `className` / `xstyle` / `style` | 同名 props / 原生 `class` / `style` |
| `useOverlay()` | 同名 composable（返回 `containerRef`、`containerProps`、`element: ComputedRef<VNode>`、`renderOverlay`、`effectiveIsOpen`） |

事件：全部为原生事件（透传到根元素，官方同样）。无 `emits`。

## 示例

```vue
<Overlay showOn="hover" content="Quick view">
  <AspectRatio :ratio="16 / 9">
    <img src="/hero.jpg" alt="" />
  </AspectRatio>
</Overlay>
```

## 已知偏差

- 触摸点击切换用 `click` 单事件（官方 `useClickableContainer` 的 click/mouseup 去重未移植，TEMP-PENDING）。
- `MediaTheme` 的 `auto` 亮度测量沿用主题包已登记裁剪（`auto` → fallback）。
- 子元素圆角复制在挂载与打开状态变化时执行（官方用 layout effect + Activity re-show）。

parity：CSS ✅ / DOM ✅（9 fixtures）。

## 一致性

# Overlay 一致性报告

- 官方来源：`src/Overlay/`（Overlay.tsx 147 行 + OverlayScrim.tsx 295 行 + useOverlay.tsx 243 行）
- Vue 实现：`packages/core/src/components/Overlay/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅（含下方已登记差异）
- 覆盖：fixtures 9 条（showOn × scrim × position × align × 受控/非受控）

## parity:css

`keys 22 · ✅ 22 · ⚠️ 0 · ❌ 0 · 多余属性 0`

## parity:dom

`fixtures 9 / ❌ 0`（官方 React SSR 与 Vue SSR 归一化后逐节点一致，含
ThemeProps 稳定类、`data-position`、MediaTheme 的 `data-astryx-media`、inert）。

## 已登记偏差

| # | 位置 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | 触摸切换 | 官方 `useClickableContainer` 做 click/mouseup 去重；Vue 版用 click 单事件 | 触摸设备上极少数合成事件序列可能双触发；悬停/键盘路径不受影响 |
| 2 | 媒体查询首帧 | `useMediaQuery('(hover: none)')` 首帧 serverDefault=false，挂载后校正 | 纯 CSR 首帧触摸判定晚一帧（与官方 hydration 语义等价） |
| 3 | MediaTheme auto | 主题包 `auto` 亮度测量未移植（`auto` → fallback） | `scrim` 只支持 dark/light/false，与官方 Overlay 一致 |
| 4 | 圆角复制时机 | 官方 layout effect + 隐藏 Activity re-show；Vue 在 mounted / 打开状态变化时 | 子元素在层显示后改变自身圆角时可能不跟随（低频） |

## 未覆盖

- `useOverlay` 的 `useClickableContainer` 触摸手势细节：共享 composable 已落地，菜单/触摸域细节依赖 G1（命中测量/手势内核残余）。
---

## L5 视觉回归（Wave 10，2026-11-24）

- 结果：`node scripts/parity/parity-visual.mjs Overlay` **9/9 ✅、最大差异率 0.000%**
  （修复前 `light-bottom-start` 0.269%、`dark-top-center` 0.381%、`controlled-open` 0.313% ❌）。
- 根因（**harness 问题，不是组件实现**）：官方 OverlayScrim 用 `MediaTheme` 包住内容，
  `MediaTheme` 的原子样式是 `display: contents` + `color: var(--color-text-primary)`。
  `parity-visual.mjs` 的 Vue 侧样式装配只扫 `packages/core/src/components/**/*.vue`，而
  `src/theme/MediaTheme.vue`（以及 `Theme.vue`）不在 components/ 下，其 `<style>` 从未注入
  → Vue 侧 MediaTheme 包装盒是普通 block（无 `display:contents`、无 color），dark scrim 上的
  说明文字仍是暗色，而官方是媒体上下文反色后的浅色。
- 修法：`collectVueStyles()` 抽出 `collectSfcDir()`，除 components/ 外再采集
  `packages/core/src/theme` 下 SFC 的 `<style>`（与 Vite 构建产出的 styles.css 对齐）。
  该修复同时消除 `Toast`（6/6 ✅）与 `Lightbox`（19/19 ✅）此前同类假差异。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。