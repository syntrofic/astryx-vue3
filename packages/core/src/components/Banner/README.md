# Banner（持久状态横幅）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Banner/Banner.tsx)
> `src/Banner/Banner.tsx`（895 行）+ `useCollapsible` + `edgeCompensation.stylex.ts` + `index.ts`。
> 一致性报告：[docs/parity/Banner.md](../../../../../docs/parity/Banner.md)。

持久状态通知横幅（info / warning / error / success）：头部彩色状态背景 + 可选描述 + 可选操作 +
可折叠内容区 + 可关闭。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Banner.vue` | SFC + `<style>` |
| `Banner.types.ts` | `BannerStatusMap` / `BannerStatus` / `BannerContainerMap` / `BannerContainer` / `CollapsibleConfig` / `BannerProps` |
| `Banner.fixtures.ts` | 28 条 fixtures（4 状态 + 未知回落 + 描述/图标/容器/海拔/内容区/alert/endContent + 内置控件 tooltip 5 条） |
| `Banner.test.ts` | 27 个用例（含可折叠/关闭行为） |
| `index.ts` | 导出组件与类型 |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `status`（必填） | `status` | 反射 `data-status`；未知状态回落基础视觉（无图标、无状态底色） |
| `title: ReactNode`（必填） | `title?: VNodeChild` + **`title` 插槽** | — |
| `description?: ReactNode` | `description?: VNodeChild` + **`description` 插槽** | 空串视为不渲染 |
| `icon?: ReactNode` | `icon?: VNodeChild` + **`icon` 插槽** | 自定义图标用 aria-hidden 包裹 div |
| `isDismissable?: boolean`（默认 false） | `isDismissable` | 内部管理 dismissed；关闭前把焦点还给进入前的元素 |
| `onDismiss?: () => void` | **`@dismiss` 事件** | ADR-5 回调 → emit |
| `dismissLabel?: string` | `dismissLabel` | 默认 "Dismiss {title}"（title 为字符串时） |
| `endContent?: ReactNode` | `endContent?: VNodeChild` + **`end-content` 插槽** | 头部 end 区操作 |
| `container?: 'card' \| 'section'`（默认 card） | `container` | 反射 `data-container` |
| `elevation?: 'none'\|'low'\|'med'\|'high'`（默认 none） | `elevation` | 反射 `data-elevation` |
| `collapsible?: boolean \| CollapsibleConfig`（默认 true） | `collapsible` | 默认开、初始收起；`false` 常驻；`{isOpen,onOpenChange}` 受控 |
| `role` | `role` | `role="alert"` 时 role 与 `aria-*` 移到消息元素 |
| `xstyle` | `xstyle` | 合并进根元素内联样式 |

> 事件：`@dismiss`（无参数）、`@open-change(isOpen)`（与 `collapsible.onOpenChange` 同时触发，二者都在时都调用）。

## DOM / 主题契约

```html
<div class="astryx-banner-frame" data-container="card" data-elevation="none">
  <div class="astryx-banner" data-container="card" data-status="info">
    <span aria-hidden="true" data-status="info" class="astryx-icon astryx-banner-icon" …>…</span>
    <div class="astryx-banner-message">
      <div class="astryx-banner-title">Title</div>
      <div class="astryx-banner-description">Description</div>
    </div>
    <div class="astryx-banner__end-area" style="--astryx-banner-edge-start:…;--astryx-banner-edge-end:…">
      …endContent / toggle Button / close Button…
    </div>
  </div>
  <div class="astryx-banner-content" data-container="card" data-status="info">…children…</div>
</div>
```

- 主题 target 类：`.astryx-banner-frame`、`.astryx-banner`、`.astryx-banner-icon`、`.astryx-banner-message`、
  `.astryx-banner-title`、`.astryx-banner-description`、`.astryx-banner-content`、`.astryx-banner-close`；
- `data-container`/`data-elevation`/`data-status` 逐字符反射；状态底色/文字来自 `--color-*-muted` / `--color-on-*-muted`；
- end 区承载操作/开关/关闭按钮；edge-comp 用 `:has(> [data-astryx-edge-comp]:first/last-child)` 负 margin；
- `role="alert"`：根元素不输出 role，role 与 `aria-*` 落在消息元素；操作/内容区不参与播报；
- 内置控件复用 `Button` / `Icon` / `Tooltip`（官方同款组合）。

## 已登记偏差

1. `<p>` → 官方已改成 `<div>`；Vue 同 `<div>`。
2. Vue 保留具名插槽及默认插槽，与对应的 VNode props 一起支持。
3. 关闭/展开按钮的 tooltip 由 Button 的 `tooltip` prop 承接（Button 侧已接线：SSR 输出悬空
   `aria-describedby` + 惰性 `<template>` 哨兵，客户端 hover/focus 渲染提示表面）；见
   `docs/parity/Button.md` 的「tooltip 的 SSR 注入」与 `docs/parity/Banner.md`。
4. 内部类 `astryx-banner__*`（官方只有哈希类）。
5. 官方标题与描述之间有一个空格文本节点（供主题单行布局使用）；Vue 模板以条件文本节点复刻，
   归一化后不影响 parity。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Banner  # 31/31 ✅
node scripts/parity/parity-dom.mjs Banner                         # 28/28 ✅
node scripts/parity/parity-css.mjs Banner                         # keys 30 · ✅30 · ❌0
```
