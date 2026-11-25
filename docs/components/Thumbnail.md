# Thumbnail

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Content / Thumbnail · 官方源码 `Thumbnail`（579 行）

Thumbnail displays a compact, square preview of an image attachment. It shows a shimmer effect while uploading, the image on success, and a placeholder icon when no source is set. Use it in chat composers, file upload lists, or anywhere you need a small image preview with optional remove and click actions.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `src` | `string` |  | `` | Image source URL. |
| `alt` | `string` |  | `` | Alt text for the image. When omitted, the image is explicitly decorative (alt="", role="presentation", aria-hidden) and hidden from screen readers; a dev warning fires if neither alt nor label is set. |
| `label` | `string` |  | `` | Accessible label (e.g. file name). Shown as tooltip on hover. |
| `onRemove` | `(e: React.MouseEvent) => void` |  | `` | Callback for the overlaid remove button. |
| `onClick` | `(e: React.MouseEvent) => void` |  | `` | Click handler. Adds button semantics and a hover overlay. |
| `isLoading` | `boolean` |  | `false` | Shows skeleton (no src) or upload overlay (with src). |
| `isDisabled` | `boolean` |  | `false` | Whether the thumbnail is disabled. |
| `showRemoveOn` | `'always' \| 'hover'` |  | `'hover'` | When the remove button is visible. `hover` (the default) reveals it on hover and on keyboard focus, and keeps it visible under a coarse primary pointer (a phone or tablet); `always` shows it at rest. Only applies when `onRemove` is set. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |
| `className` | `string` |  | `` | CSS class name for the root element. Prefer xstyle for styling; className is provided for integration with non-StyleX systems. |
| `style` | `CSSProperties` |  | `` | Inline styles for the root element. Prefer xstyle for styling; inline styles bypass StyleX optimization. |
| `data-testid` | `string` |  | `` | Test selector for automated testing frameworks. |

**关键词**：`thumbnail`、`attachment`、`preview`、`image`、`upload`、`dismiss`、`remove`、`loading`

## Vue 用法

# Thumbnail（缩略图预览卡）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Thumbnail/Thumbnail.tsx)
> `src/Thumbnail/Thumbnail.tsx`（579 行）+ `Thumbnail.doc.mjs` + `index.ts`。
> 一致性报告：[docs/parity/Thumbnail.md](../../../../../docs/parity/Thumbnail.md)。

方形图片附件预览：加载中显示骨架屏/上传遮罩，成功显示图片，失败/无图显示占位剪影；
可选覆盖式删除按钮、可选点击打开（灯箱）与 Tooltip。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Thumbnail.vue` | SFC + `<style>`（含 0-DOM 的 Tooltip 条件包裹组件） |
| `Thumbnail.types.ts` | `ThumbnailProps` |
| `Thumbnail.fixtures.ts` | 10 条 fixtures |
| `Thumbnail.test.ts` | 18 个用例（图片/回退/交互/删除/可访问名/样式契约） |
| `index.ts` | 导出组件与类型 |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `src?: string` | `src` | 加载/成功/失败三态 |
| `alt?: string` | `alt` | 省略 → 装饰性（`alt=""` + `role="presentation"` + `aria-hidden`） |
| `label?: string` | `label` | Tooltip 文本 + 可访问名（`label — alt`） |
| `onRemove?: (e) => void` | `onRemove`（函数 prop） | 保留官方原生事件签名；点击 stopPropagation；`@remove` 不额外声明（避免与同名监听重复调用） |
| `onClick?: (e) => void` | `onClick`（函数 prop） | 提供时渲染 Open 按钮（`aria-label="Open {name}"`） |
| `isLoading?: boolean` | `isLoading` | 无 src → Skeleton；有 src → 图片 + 上传遮罩 Spinner |
| `isDisabled?: boolean` | `isDisabled` | 根 `opacity: 0.5` + `pointer-events: none`；按钮 `aria-disabled` |
| `showRemoveOn?: 'hover' \| 'always'` | `showRemoveOn` | hover：悬停/键盘聚焦显示，粗指针常显 |
| `xstyle` | `xstyle` | 合并进根元素内联样式 |

## DOM / 回退契约

```html
<div role="group" aria-label="a.png — A" class="astryx-thumbnail">
  <div class="astryx-thumbnail__image-container">
    <img src="/a.png" alt="A" class="astryx-thumbnail__image" />
    <div class="astryx-thumbnail__inset-border"></div>
  </div>
</div>
```

- 三态：`isLoading && !src` → Skeleton（radius 2）；`isLoading && src` → 图片 + 上传遮罩（Spinner sm/onMedia）；
  `(!isLoading && !src) || error` → 占位剪影 SVG（官方 24×24 path 逐字符）；无 `alt` → 装饰性图片；
- 可交互：Open 按钮铺满容器（焦点环由容器 `:has(:focus-visible)` 绘制）；
- 删除按钮走真实 `Button`（secondary/sm/icon-only）+ fixed `--color-overlay` 刮层 + `--color-on-dark` 图标；
  点击 stopPropagation，禁用时压住 Enter/Space；
- `usePressFeedback` 触摸按压模型：可交互容器带 `data-astryx-pressable`，`::after` 层按 `data-astryx-press` 绘制。

## 已登记偏差

1. hover 显隐用 CSS（`opacity` 过渡）近似官方 `useContainerReveal`（布局保持的 reveal）；
2. `useBusyAnnouncement`（上传开始时的忙碌播报）未移植；
3. marks 无；开发期警告复用 `useDevWarning`（`src` 无 `alt`/`label`/aria 名源时警告一次）；
4. 内部类 `astryx-thumbnail__*`（官方只有哈希类）。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Thumbnail  # 18/18 ✅
node scripts/parity/parity-dom.mjs Thumbnail                         # 10/10 ✅
node scripts/parity/parity-css.mjs Thumbnail                         # keys 12 · ✅10 · ⚠️2 · ❌0
```

## 一致性

# Thumbnail 一致性报告

- 官方来源：`packages/core/src/Thumbnail/Thumbnail.tsx`（579 行）+ `Thumbnail.doc.mjs` + `index.ts`
- Vue 实现：`packages/core/src/components/Thumbnail/`
- 结论：**DOM ✅ / 样式 ✅（2 条引号归一化 ⚠️）/ 行为 ✅（hover reveal 与忙碌播报见未覆盖）**
- 覆盖：`Thumbnail.fixtures.ts` 10 条；图片成功、无 src 占位、无 alt 装饰性、isLoading 无/有 src、
  isDisabled、label+alt / label-only / alt-only 命名、data-testid/className
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs Thumbnail` → fixtures ✅ 10 / ❌ 0
  - `node scripts/parity/parity-css.mjs Thumbnail` → keys 12 · ✅ 10 · ⚠️ 2 · ❌ 0 · 多余属性 0
  - `node_modules/.bin/vitest run packages/core/src/components/Thumbnail` → 18/18 ✅

## DOM / 回退一致性

- 根 `role="group"` + `aria-label`：`label && alt` → `label — alt`；否则 label ?? alt ?? "Thumbnail" ✅
- 图片成功：`<img src alt>` + `astryx-thumbnail__inset-border`（1px inset 边框）✅
- 无 src / error：占位剪影 SVG（24×24 + 官方 path）✅
- 无 alt：`alt=""` + `role="presentation"` + `aria-hidden="true"`（装饰性）✅
- isLoading 且无 src：Skeleton（`aria-hidden` + 100% 尺寸 + radius 2）✅；
  isLoading 且有 src：图片 + 上传遮罩 + `<Spinner size="sm" shade="onMedia" aria-hidden>` ✅
- label 存在：整个缩略图包在 Tooltip 元素触发器内（display:contents 包裹 + 官方 `<template>` 占位由 Tooltip 产出）✅

## 样式映射（逐条照抄官方 `stylex.create`）

| 官方 key | 要点 |
| --- | --- |
| `root` | relative / inline-flex column / `width: 64px` / `flex-shrink: 0` / `isolation: isolate` |
| `imageContainer` | relative / 100% / `aspect-ratio: 1` / `--radius-element` / overflow hidden / `--color-neutral` |
| `image` / `insetBorder` / `placeholder` | 100% + `object-fit: cover`；inset 1px 边框；占位 flex 居中 + `--color-icon-secondary` |
| `interactive` / `interactiveButton` | cursor pointer/default + 打开按钮铺满容器 |
| `overlay` | `::after` 透明层：`--_press-overlay` 三值（transparent/pressed/hover）、transition-property/duration/timing 全部条件值、`--_press-paint-image` 按压图像 |
| `removeSlot` / `removeButtonOverrides` | 右上角绝对定位；`--_button-radius`、20px 高/宽、`--color-overlay` + `--color-on-dark`、`--_thumbnail-hit-inset` 0px/-2px、`::after` 命中区 |
| `disabled` / `uploadOverlay` | opacity 0.5 + pointer-events none；遮罩 + `--color-overlay` + 圆角继承 |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| `content: ''` 值 ⚠️ | parity 工具把官方 spec 的 `""` 归一化为空串，我们的原始值为 `''`（CSS 语义相同） | 纯归一化差异；`::after` 内容一致 |
| hover 显隐用 CSS opacity 过渡 | 官方 `useContainerReveal` 未移植 | 视觉近似（布局保持、无位移）；键盘聚焦仍显示 |
| `useBusyAnnouncement` 未移植 | 依赖播报子系统 | 上传开始不额外播报（图片区域有静态 Spinner） |
| 内部类 `astryx-thumbnail__*` | ADR-1 | 不承诺稳定；主题契约在 `.astryx-thumbnail` 稳定类 |

## 未覆盖 / 后续

- `onClick`（可交互 Open 分支）与 `onRemove`（删除按钮）：函数 prop 不可 JSON 序列化，未纳入 parity fixtures；
  由 `Thumbnail.test.ts` 覆盖（Open 按钮 aria-label / inert 状态 / 删除回调与 stopPropagation / disabled）。
- 触摸 press 层的视觉（`data-astryx-press` 状态）由单测 + composables 测试覆盖。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。