# BottomSheet — 底部面板

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/BottomSheet/`（`BottomSheet.tsx` 1384 行、
  `BottomSheetPanel.tsx` 1375、`BottomSheetSwitcher.tsx` 1162、`bottomSheetStack.ts` 2017、
  `useSheetGestures.ts` 2086、`snapOffsets.ts` 245、`BottomSheetEdgeTint.tsx`、`index.ts`、两份 `.doc.mjs`）
- Vue 实现：本目录（`BottomSheet.vue` / `BottomSheetPanel.vue` / `BottomSheetSwitcher.vue` /
  `BottomSheet.types.ts` / `BottomSheetSwitcher.context.ts` / `snapOffsets.ts` / `useSettledOpen.ts` /
  `BottomSheet.fixtures.ts` / `BottomSheetSwitcher.fixtures.ts` / `BottomSheet.test.ts` / `index.ts`）
- 一致性：DOM ✅ / 样式 ✅ / 行为 ✅（核心 + 多 sheet 堆叠/让位/单一 scrim 交接）；
  拖拽与 replace handoff 按裁剪范围实现并登记
  （详见 `docs/parity/BottomSheet.md`、`docs/parity/BottomSheetSwitcher.md`）

## 用法

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {BottomSheet} from '@syntrofic/core/BottomSheet';
const open = ref(false);
</script>

<template>
  <BottomSheet
    :is-open="open"
    label="Options"
    height="capped"
    :snap-points="[0.5]"
    @open-change="open = $event">
    <div style="padding: 16px">Sheet content</div>
  </BottomSheet>
</template>
```

## API 映射（官方 React → Vue）

| 官方 | Vue |
| --- | --- |
| `isOpen` + `onOpenChange`（standalone） | `isOpen` prop + `@open-change`；emit `update:isOpen` |
| `sheetId`（BottomSheetSwitcher step，已 deprecated） | `sheetId` prop（仅在 Switcher 内生效） |
| `label`（必填）/ `height`（默认 'capped'）/ `snapPoints` / `hasScrim`（默认 true）/ `purpose`（默认 info）/ `padding` | 同名 props |
| `finalFocusRef` | 接受原生元素、Vue 模板引用或带 `current` 的对象。面板关闭时读取当前目标。 |
| `children` | 默认插槽 |
| `className` / `style` / `xstyle` | 同名 props（落在 panel 根元素，与官方一致） |
| `ref`（转发到 panel div） | `defineExpose({el(), dialogEl})` |
| 其余原生属性（`aria-*` / `data-*` / `id`） | attrs 透传到 panel 根元素 |

`BottomSheetSwitcher`：`activeSheet`（string|null）+ `onActiveSheetChange` + `hasScrim` + 插槽（多个 step）。
`dialogRef` 可接原生 dialog 的回调或引用对象，随活跃、退场及关闭后保留的宿主切换。Vue 模板内可通过 `:dialog-ref="setDialog"` 传入回调。

## 行为要点

- 模态：`showModal()` + `::backdrop`（scrim）+ 页面 inert + 滚动锁 + 焦点包含；非模态：
  `showPopover('manual')`。无原生 API 环境回退 `open` 属性。
- `aria-label=label`；`purpose=required` + modal → role=alertdialog；`aria-modal` 只在打开时写。
- 打开后聚焦 panel（tabindex=-1）；关闭后焦点还给 opener / `finalFocusRef`。
- Escape 走共享关闭栈（required 吞键）；scrim 点击仅 purpose=info。
- 结构逐节点复刻官方 SSR：`.astryx-bottom-sheet`（高度预算 `--_sheet-budget` / 预留 `--_sheet-reserve`）>
  抓握条 `.astryx-bottom-sheet-handle`（`aria-hidden`、`touch-action:pinch-zoom; cursor:grab`）>
  滚动区 role=group（`data-scroll-*`）> 内容盒 `data-scroll-content`。
- 高度预算：hug/tall = 92dvh（hug 为 fit-content），capped = 62dvh，数字 = px。
- 拖拽（简化）：抓握条 pointer 跟手位移 + 松手吸附最近 detent（`snapOffsets.ts` 纯函数）/
  超过阈值 dismiss；peek/速度弹簧/滚动区联动未移植（见 parity 文档）。

## Layer 复用

- `useLayerDismissal`（共享关闭栈 + 覆盖层排序）、`useLayerDepth`/`provideLayerDepth`、
  `useScrollLock`、`useFocusRegionContainment`、`useLayerId`（间接，经 Dialog 族）。
- `snapOffsets.ts` 为官方纯函数文件的逐行移植（无 DOM/框架依赖），单测直接覆盖。
- 不使用 `<Layer>`：官方 BottomSheet 是原生 `<dialog>` 顶层表面。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）（详见 docs/parity/BottomSheet.md）

- `bottomSheetStack` 已移植核心（`bottomSheetStack.ts`）：host 注册、打开顺序排序、
  top/covered/depth 视图、让位后退类、单一 scrim 与交接、顶层顺序校正、covered
  sheet inert/aria-hidden、Escape 只关顶层。replace handoff / 按压来源判定 /
  closing group / deferred non-modal top-layer 仍未移植。
- `useSheetGestures` 全量手势（速度弹簧、橡皮筋、滚动联动、peek scrim 曲线）仅保留核心拖拽吸附。
- `useMobileKeyboard`：tall 键盘 **inset/reveal 已接线**（`BottomSheetPanel` 订阅键盘高度，
  内容盒写 `--astryx-bottom-sheet-keyboard-inset`）；**ride 已接线（W10-A06）**：reveal 滚动
  由内容骑 Gboard show slide、hide slide 期间保留 inset 并骑回静止位置（结束后一次性提交），
  无 guide 的触摸浏览器骑 `KEYBOARD_SPRING`。
- `BottomSheetEdgeTint` 动态渐变、`ModalAnnounceProvider`、`useModalOutlet`、input hold。
- `useScrollableArea` 的溢出测量（body `data-scroll-*` 恒为 true，SSR 与官方一致）。
- `BottomSheetSwitcher` 仅保留「激活 step 呈现/切换/请求关闭」的最小生命周期（官方已 deprecated）。
