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

## 退出与焦点

- 退出优先使用 `transitionend` 或 `transitioncancel`，备用计时读取实际 transform 过渡时长和延迟。
- 非模态路径通过共享层运行时进入顶层。退出时先隐藏面板、归还焦点，再向原生元素派发 `close`。
- DrawerHeader 的关闭按钮使用当前语言和共享 Tooltip。跨文档焦点与出入场待浏览器复验。
