# Drawer

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Overlay / Drawer · 官方源码 `Drawer`（1273 行）

Side panel that floats above page content, using the native <dialog> element. Slides in from the inline start or end edge; full height, never reflows the layout underneath. Like Dialog, it is a container: set padding (or a theme's drawer padding) and a lone Section child or bleed children such as Table and Divider align against that inset. The default inset is --spacing-4 (16px), as in Dialog.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `isOpen` | `boolean` | ✅ | `` | Whether the drawer is open. Fully controlled; pair with onOpenChange. |
| `onOpenChange` | `(isOpen: boolean) => void` | ✅ | `` | Called when the drawer requests an open-state change. Escape and a scrim click call it with false as purpose allows; a DrawerHeader given the same callback calls it from its close button. The caller owns the open state. With sibling drawers open, Escape only closes the last-opened one. |
| `label` | `string` | ✅ | `` | Accessible label for the drawer. Required; the drawer has no built-in heading to derive a name from. |
| `children` | `ReactNode` | ✅ | `` | Drawer content, rendered inside a full-height scrollable area. Compose your own header/body/footer; an element with data-autofocus is focused on open. Children stay mounted during the exit animation; keep the last-selected item rendered instead of nulling content on close. |
| `side` | `'start' \| 'end'` |  | `'end'` | Edge the drawer slides from: 'end' is right in LTR (the inspector convention), 'start' is left. Inline axis only; for a bottom sheet use BottomSheet. |
| `width` | `number \| string` |  | `400` | Desktop width budget. A number is pixels; a string is any CSS length ('50%', '32rem'). Below the 640px mobile breakpoint this remains the maximum while the drawer preserves a 56px reveal of the page behind. |
| `experimental` | `{isFullWidthOnMobile?: boolean}` |  | `` | Experimental options: anything in this object may change or be removed in a patch release, and omitting it keeps the stable behavior. isFullWidthOnMobile (default false) covers the full viewport width below the 640px mobile breakpoint instead of preserving the default 56px reveal of the page behind, which makes the drawer read as an overlay, not a navigation. |
| `hasScrim` | `boolean` |  | `true` | Modal scrim behind the drawer. true uses showModal() (top layer, focus trap, scroll lock; clicking the scrim closes unless purpose prevents it; modal only); false uses the manual Popover API for a non-modal top-layer overlay that does NOT trap focus and keeps the page behind interactive. |
| `purpose` | `'required' \| 'form' \| 'info'` |  | `'info'` | Configures implicit dismissal, matching Dialog. info: Escape and a scrim click close. form: Escape closes, a scrim click does not. required: neither closes (Escape is consumed) and a modal drawer is exposed as an alertdialog, so give its content a way out. A non-modal drawer has no scrim, so form and info behave the same. |
| `padding` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Internal padding of the drawer content using the spacing scale, matching Dialog. When omitted, uses the theme default for drawers: --spacing-4 (16px) unless the theme sets padding on drawer. Pass 0 for a full-bleed content area. A lone Section child escapes the padding, bleed children such as Table and Divider compensate against it, and a Layout picks it up for its regions. The content area's block-end edge adds the home-indicator safe area on top in every mode. |

**关键词**：`drawer`、`side panel`、`panel`、`inspector`、`detail view`、`overlay`、`slide`、`sidebar`、`dialog`、`side drawer`、`sidesheet`

## Vue 用法

# Drawer — 侧边抽屉

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Drawer/`
  （`Drawer.tsx` 687 行、`DrawerHeader.tsx` 266、`useDrawerDialogPresence.ts` 307、`index.ts`、`Drawer.doc.mjs`、`DrawerHeader.doc.mjs`）
- Vue 实现：本目录（`Drawer.vue` / `DrawerHeader.vue` / `Drawer.types.ts` / `Drawer.fixtures.ts` /
  `DrawerHeader.fixtures.ts` / `Drawer.test.ts` / `DrawerHeader.test.ts` / `useSettledOpen.ts` /
  `useBackdropPress.ts` / `index.ts`）
- 一致性：DOM ✅ / 样式 ✅ / 行为 ✅（退出计时/焦点回链见 `docs/parity/Drawer.md`）

## 用法

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {Drawer, DrawerHeader} from '@syntrofic/core/Drawer';
const open = ref(false);
</script>

<template>
  <Drawer :is-open="open" label="Details" @open-change="open = $event">
    <DrawerHeader title="Details" @open-change="open = $event" />
    <div style="padding: 16px">Content</div>
  </Drawer>
</template>
```

## API 映射（官方 React → Vue）

| 官方 | Vue |
| --- | --- |
| `isOpen` + `onOpenChange` | `isOpen` prop + `@open-change`；emit `update:isOpen`（`v-model:is-open`） |
| `side`（'start'/'end'，默认 end）/ `width`（默认 400）/ `label`（必填）/ `hasScrim`（默认 true）/ `purpose`（默认 info）/ `padding` / `experimental` | 同名 props |
| `children` | 默认插槽（滚动内容区） |
| `className` / `style` / `xstyle` / `data-testid` | 同名 props / attrs 透传 |
| `ref`（转发到 `<dialog>`） | `defineExpose({el, contentEl, isOpen()})` |
| `DrawerHeader` 的 title/subtitle/startContent/endContent/onOpenChange/hasDivider/endContentEdgeCompensation | 同名 props 或插槽 `title`/`subtitle`/`start-content`/`end-content` |

## 行为要点

- 有 scrim：`showModal()`（top layer、焦点包含、`::backdrop`、页面滚动锁）；
  `hasScrim=false`：`showPopover('manual')`（非模态，页面保持可交互），旧浏览器回退 `show()`、
  再退回 `open` 属性（jsdom）。
- `purpose`：`required`（仅模态）→ role=alertdialog + Escape 吞键；`form` → Escape；`info` → Escape + scrim 点击。
- 关闭顺序：先播 transform 退出过渡 → 离开原生宿主 → 同一 task 隐藏面板（防「掉回布局一帧」）→ 焦点还给 opener。
- `side` 在退出期间锁定（官方 exitSide），避免消费方在关闭时清空来源状态导致面板瞬移。
- `width`：桌面预算；<640px 保留 56px 页面露出（`--astryx-drawer-mobile-width`），
  `experimental.isFullWidthOnMobile` 时全宽。
- 内容区是容器：padding 走 `--astryx-drawer-padding*` 链（默认 `--spacing-4`），显式 `padding` 用
  Layout 共享的 container-padding 类；`padding-block-end` 叠加 safe-area。
- 入场：`transform` 过渡 + `@starting-style`；reduce-motion 0.01s；页面加载即打开时不播（`--settled`）。

## Layer 复用

- `useLayerDismissal`（共享关闭栈；`isActive` 到面板真正隐藏为止，退出期间吞键）、
  `useLayerDepth`/`provideLayerDepth`、`useScrollLock`、`useFocusRegionContainment`。
- 不使用 `<Layer>`：官方 Drawer 是原生 `<dialog>` 顶层表面（非 Teleport/定位层）。

## 已登记偏差 / 缺口（详见 docs/parity/Drawer.md）

- 焦点回链/`useFocusTrap` 完整版、toast outlet、`ModalAnnounceProvider`、触摸入场 input hold。
- 非模态路径的 top-layer 重排（notifyTopLayerEntry）与合成 `close` 事件。
- 退出计时用 transitionend + 300ms 背压（官方按 computed duration 精确计时）。
- `LayoutHeader` 仍为内部复刻（`Layout` 组件族**已移植**，本组件尚未改用，TEMP-PENDING 接线）；
  `DrawerHeader` 的 Tooltip marker 缺失（Tooltip 已移植，未接线）、i18n 固定英文（i18n 已移植，未接线）。

## 一致性

# Drawer 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` `src/Drawer/Drawer.tsx`（687 行）+ `useDrawerDialogPresence.ts`（307）+ `index.ts` + `Drawer.doc.mjs`
- Vue 实现：`packages/core/src/components/Drawer/`（`Drawer.vue` / `DrawerHeader.vue` / `.types.ts` / `.fixtures.ts` / `DrawerHeader.fixtures.ts` / `.test.ts` / `useSettledOpen.ts` / `useBackdropPress.ts` / `index.ts` / `README.md`）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**（退出计时等见偏差）
- 覆盖：fixtures 11 条（Drawer）：default / closed / side=start / hasScrim=false / purpose(form·required) / width 字符串 / experimental.isFullWidthOnMobile / padding(0·2) / className

## 自动化结果（2026-11-24）

- `node scripts/parity/parity-dom.mjs Drawer DrawerHeader`：**fixtures ✅ 19 / ❌ 0（Drawer 11 + DrawerHeader 8），组件 2/2**
- `node scripts/parity/parity-css.mjs Drawer`：**keys 19 · ✅ 18 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
  - ⚠️ `inlineSize`：官方 spec 抽取把动态 `width`（desktopWidth/mobileWidth 两个表达式）序列化成
    `"[object Object]"`；Vue 版按 ADR-4 用 `var(--astryx-drawer-width)` +
    `@media (max-width: 640px) { width: var(--astryx-drawer-mobile-width) }`，L2 的内联变量数量/值一致。
- `node_modules/.bin/vitest run packages/core/src/components/Drawer`：**20/20 ✅**（Drawer 12 + DrawerHeader 8）
- `node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json`：本组件文件无错误

## a11y / 焦点行为对照

| 官方行为 | Vue 版 | 结果 |
| --- | --- | --- |
| `showModal()`（hasScrim）/ `showPopover('manual')`（非模态）/ 旧浏览器回退 `show()` | 同左 + 无原生 API（jsdom）时回退 `open` 属性 | ✅ |
| `aria-label=label`（required）；非模态 `popover="manual"`；required+modal → role=alertdialog | 同左 | ✅ |
| `aria-modal` 只在水合后的 modal 上写 | 同左 | ✅ |
| 内容区 `<div tabindex="-1">`（对话框的聚焦步骤落在面板本身） | 同左 | ✅ |
| `data-autofocus` 目标在宿主呈现后聚焦；关闭后焦点还给 opener | 同左（简化版 focus return） | ⚠️ 见偏差 1 |
| Escape 交给共享关闭栈；`required` 吞键；`cancel` preventDefault 后按栈规则应答 | 复用 Layer `useLayerDismissal` | ✅ |
| scrim 点击：purpose=info；按下/抬起都在 dialog 上 | `useBackdropPress` 简化版 | ⚠️ 偏差 2 |
| 模态时锁页面滚动；非模态不锁 | 复用 `useScrollLock` | ✅ |
| 面板滑入/滑出 transform 过渡；reduce-motion 0.01s；页面加载即打开不播 | CSS 逐条翻译 + `--settled` 类 | ✅ |
| 关闭时先播退出、再离开原生宿主并同一 task 隐藏（防一帧掉回布局） | `waitForExit`：transitionend/transitioncancel + 背压计时器，然后 hide + `--rendered` 移除 | ⚠️ 偏差 3 |
| `side` 在退出期间锁定（官方 exitSide） | 同左（`exitSide` shallowRef） | ✅ |
| 移动端（<640px）保留 56px 页面露出 / experimental 全宽 | 同左（CSS 变量 + media query） | ✅ |
| 焦点陷阱（useFocusTrap） | 复用 `useFocusRegionContainment`（Tab 包含） | ⚠️ 偏差 1 |

## 已登记偏差

1. **焦点返回/陷阱简化**：官方 `useFocusTrap`（带回链）与 `focusReturn`（track/restore/repair）
   未完整移植；Vue 版用 `useFocusRegionContainment` + 自管 opener 记录/恢复，缺少
   trigger→anchor 兜底与多 document 归属。影响：极端嵌套/iframe 场景。
2. **遮罩按压层级规避**：无 `outsidePress` 计数，仅 target 判据（同 Dialog）。
3. **退出计时**：官方读取 computed transition duration（含 delay）精确计时；Vue 版用
   `transitionend` + 300ms 背压计时器（两个事件类型都监听）。极端自定义 theme 时长下
   关闭可能晚/早一帧边缘，但「先退出再离开宿主」的顺序保持。
4. **非模态合成 close 事件**：官方 popover 路径在焦点恢复后补发合成 `close`，
   Vue 版未补发（消费方 onClose 监听在非模态抽屉上收不到一次人工 close）。
5. **toast outlet / ModalAnnounceProvider / 触摸入场 input hold** 未移植（随 Dialog 一并裁剪）。

## 未覆盖 / 后续（GAP 依赖见 docs/09-known-gaps.md 与 docs/parity/temp-pending-triage.md）

- `useDrawerDialogPresence` 的 `flushSync` 同 task 隐藏、`notifyTopLayerEntry`、popover 操作计数
- `focusReturn` 回链、`useModalOutlet`、`ModalAnnounceProvider`
- 官方 `onKeyDown` 透传：Vue 版通过 attrs 原样绑定到 dialog（行为等价）

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。