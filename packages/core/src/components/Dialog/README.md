# Dialog — 模态对话框

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Dialog/`
  （`Dialog.tsx` 1087 行、`DialogHeader.tsx` 322、`DialogContext.ts`、`useImperativeDialog.tsx`、`index.ts`、`Dialog.doc.mjs`、`DialogHeader.doc.mjs`）
- Vue 实现：本目录（`Dialog.vue` / `DialogHeader.vue` / `Dialog.types.ts` / `Dialog.context.ts` /
  `useSettledOpen.ts` / `useBackdropPress.ts` / `Dialog.fixtures.ts` / `DialogHeader.fixtures.ts` /
  `Dialog.test.ts` / `DialogHeader.test.ts` / `index.ts`）
- 一致性：DOM ✅ / 样式 ✅ / 行为 ✅（详见 `docs/parity/Dialog.md`、`docs/parity/DialogHeader.md`）

## 用法

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {Dialog, DialogHeader} from '@syntrofic/core/Dialog';
const open = ref(false);
</script>

<template>
  <button @click="open = true">Open</button>
  <Dialog v-model:is-open="open">
    <DialogHeader title="Dialog title" @open-change="open = $event" />
    <div style="padding: 16px">Content</div>
  </Dialog>
</template>
```

## API 映射（官方 React → Vue）

| 官方 | Vue |
| --- | --- |
| `isOpen` + `onOpenChange` | `isOpen` prop + `@open-change` 事件；同时 emit `update:isOpen`（`v-model:is-open`） |
| `children` | 默认插槽 |
| `width` / `maxHeight` / `position` / `variant` / `purpose` / `padding` | 同名 props（默认值同官方：400 / '75dvh' / 'standard' / 'info'） |
| `className` / `style` / `xstyle` | 同名 props（class/style 合并到根 `<dialog>`） |
| `ref`（转发到 `<dialog>`） | `defineExpose({el, innerEl, isOpen(), show(), close()})` |
| `DialogHeader` 的 `title`/`subtitle`/`startContent`/`endContent` | 同名 props（字符串）或同名插槽 `title` / `subtitle` / `start-content` / `end-content`（富内容） |
| `DialogHeader.onOpenChange` | 同名函数 prop（`@open-change` 也可，Vue 归一为 `onOpenChange` prop） |
| 其余原生属性（`aria-*` / `data-*` / `id` / 事件） | attrs 透传 |

## 行为要点（与官方逐条对齐）

- 原生 `<dialog>` + `showModal()`：top layer、页面 inert、`::backdrop` 遮罩；无原生 API 的环境（jsdom/旧浏览器）回退 `open` 属性。
- 服务端/水合首帧渲染关闭态；水合后首次打开「静默」（`useSettledOpen`）。
- `purpose`：`required` → `role="alertdialog"`、Escape 吞键、遮罩不关；`form` → 仅 Escape；`info` → Escape + 遮罩点击。
- `aria-modal="true"`（水合首帧不写，同官方）；默认 `aria-labelledby` 由 DialogHeader 标题 id 提供（调用方 `aria-label`/`aria-labelledby` 优先）。
- 打开后按 `data-autofocus` 聚焦：显式子请求优先，其次标题（`data-autofocus="dialog-title"`）。
- Escape / `cancel` 走 Layer 的共享关闭栈（`useLayerDismissal`）；滚动锁 `useScrollLock`；焦点包含 `useFocusRegionContainment`。
- 入场：方向位移 + scale（`--dialog-dir-*` 在打开前写入），reduce-motion / coarse 指针变体逐条翻译。

## Layer 复用

- `useLayerDismissal`：加入全库共享关闭栈（Escape 一次只关栈顶层、IME 保护、`block` 吞键）。
- `useLayerDepth` + `provideLayerDepth`：层内再开浮层时提高嵌套深度。
- `useLayerId`：生成与 React 同形的标题 id（L2 归一化用）。
- `data-astryx-layer-root` 标记（官方 `layerClickBoundary` 的层根标记）由本组件手写输出；
  `layerClickBoundary` 的点击边界与 `LayerContentBoundary` 裁剪见 parity 文档。
- **不**使用 `<Layer>` 组件本身：官方 Dialog/Drawer/BottomSheet 用原生 `<dialog>` 顶层渲染，不走 Layer 的定位/Teleport。

## 已登记偏差 / 缺口（详见 docs/parity/Dialog.md）

- 焦点返回链（track/restore/repair）、第二 document 归属、遮罩按压的层级规避计数。
- 触摸入场 input hold、toast outlet（`useModalOutlet`）、`ModalAnnounceProvider`、
  `LayerContentBoundary` / `LayerClickBoundary` 完整语义。
- `DialogHeader` close 按钮的 Tooltip `<template>` marker（`Tooltip` 子系统已移植，本组件尚未接线）。
- `useImperativeDialog` 提供 `show`、`hide`、响应式 `isOpen` 和可渲染的 `element`；命令式调用管理开闭状态。
- 关闭时官方立即卸载（无退出动画）；Vue 同。
