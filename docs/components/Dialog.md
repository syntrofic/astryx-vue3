# Dialog

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Overlay / Dialog · 官方源码 `Dialog`（1591 行）

Modal dialog using the native <dialog> element. Modal and inline content starts with theme body text defaults. Ancestor surface/group membership ends as a whole, including group-owned state. Explicit props and unrelated contexts remain unchanged. Place intentional groups and complete required providers inside the dialog. With reduced motion the dialog never slides or scales in: on a touch screen it fades in, in 200 ms or less, and with a mouse it appears at once. On a phone or tablet (a coarse primary pointer), a tap or a drag that lands while the dialog is still entering reaches nothing, and the dialog finishes entering; keys and assistive technology stay live, and a mouse or a trackpad still clicks: at once when it was the last pointer used, otherwise once it moves.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `isOpen` | `boolean` | ✅ | `` | Whether the dialog is open. |
| `onOpenChange` | `(isOpen: boolean) => unknown` | ✅ | `` | Callback when dialog visibility changes. |
| `children` | `ReactNode` | ✅ | `` | Dialog content. |
| `width` | `number \| string` |  | `400` | Preferred width of the dialog in pixels or any CSS value. Standard dialogs clamp to their container and the dynamic viewport with spacing-token gutters so narrow viewports keep content on screen. |
| `maxHeight` | `number \| string` |  | `'75dvh'` | Maximum height of the dialog. Defaults to a dynamic viewport value so browser UI changes are reflected where supported. |
| `position` | `DialogPosition` |  | `` | Static position for the dialog; centered by default when omitted. Use logical `start`/`end` for inline offsets so positioned dialogs mirror correctly under RTL. |
| `variant` | `'standard' \| 'fullscreen'` |  | `'standard'` | Dialog variant: fullscreen expands to fill the entire viewport. |
| `purpose` | `'required' \| 'form' \| 'info'` |  | `'info'` | Controls dismissal behavior: required disables Escape and backdrop click; form disables backdrop click after interaction; info allows both. |
| `padding` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Internal padding of the dialog using the spacing scale step. |
| `isInline` | `boolean` |  | `false` | Renders dialog content inline without the <dialog> element, backdrop, or modal behavior. For documentation previews and showcases only. |

**关键词**：`dialog`、`modal`、`popup`、`overlay`、`lightbox`、`alert`、`confirm`、`prompt`、`backdrop`、`focus trap`、`imperative`

## Vue 用法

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
- i18n close 文案固定英文；`useImperativeDialog` 未移植（用受控 Dialog 替代）。
- 关闭时官方立即卸载（无退出动画）；Vue 同。

## 一致性

# Dialog 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` `src/Dialog/Dialog.tsx`（1087 行）+ `DialogHeader.tsx`（322）+ `DialogContext.ts` + `index.ts` + `Dialog.doc.mjs`
- Vue 实现：`packages/core/src/components/Dialog/`（`Dialog.vue` / `DialogHeader.vue` / `Dialog.types.ts` / `Dialog.context.ts` / `useSettledOpen.ts` / `useBackdropPress.ts` / `Dialog.fixtures.ts` / `DialogHeader.fixtures.ts` / `Dialog.test.ts` / `DialogHeader.test.ts` / `index.ts` / `README.md`）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**（裁剪与偏差见下）
- 覆盖：fixtures 16 条（Dialog）+ 11 条（DialogHeader）：default / closed / fullscreen / purpose（form、required）/ 尺寸（width 字符串、maxHeight）/ 静态 position（两组）/ padding（0、2、4）/ aria-label / aria-labelledby+describedby / className / inline；DialogHeader：title / subtitle / start/end content / divider / 三条 endContentEdgeCompensation / aria-label / className

## 自动化结果（2026-11-24）

- `node scripts/parity/parity-dom.mjs Dialog DialogHeader`：**fixtures ✅ 27 / ❌ 0，组件 2/2**
- `node scripts/parity/parity-css.mjs Dialog`：**keys 20 · ✅ 18 · ⚠️ 2 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
  - ⚠️ `sizing` / `position`：官方动态样式（`width`/`maxWidth`/`maxHeight`、`top`/`insetInline*`/`bottom`）→ Vue 按 ADR-4 用「类规则 + 内联 CSS 变量」；官方 SSR 同形态内联 `--x-*` 变量，L2 的数量/值完全一致。
- `node_modules/.bin/vitest run packages/core/src/components/Dialog`：**29/29 ✅**（Dialog 20 + DialogHeader 9）
- `node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json`：本组件文件无错误

## a11y / 焦点行为对照

| 官方行为 | Vue 版 | 结果 |
| --- | --- | --- |
| 原生 `<dialog>` + `showModal()`（top layer、页面 inert、`::backdrop`） | 同左；无 `showModal` 的环境（jsdom/旧浏览器）回退 `open` 属性 | ✅ |
| 服务端/水合首帧渲染关闭态，水合后首次打开「静默」 | `useIsHydrating` + `useSettledOpen` 同义移植 | ✅ |
| `role=alertdialog`（purpose=required）；否则保留调用方 role | 同左 | ✅ |
| `aria-modal="true"`（水合首帧不写；客户端恒为 true） | 同左 | ✅ |
| 默认 `aria-labelledby` = DialogHeader 标题 id（调用方 aria-label/labelledby 优先） | 同左：标题挂载/卸载时 sync；标题存在才写 id | ✅ |
| showModal 后按 `data-autofocus` 聚焦：显式子请求优先，其次 `data-autofocus="dialog-title"` | 同左（`focusFirstAutofocusTarget`） | ✅ |
| 关闭时把焦点还给 opener（含组件在打开态被卸载） | 简化版：记录 opener、关闭后恢复；卸载时仅在焦点丢失/仍在层内时恢复 | ⚠️ 见偏差 1 |
| Escape 经共享关闭栈：required `block`、form/info `close`；`cancel` 先 preventDefault 再按栈规则应答 | 复用 Layer 的 `useLayerDismissal`，`shouldDismissOnCloseRequest()` 同语义 | ✅ |
| 遮罩点击：pointerdown 与 pointerup 都落在 dialog 本身才关（purpose=info） | 同左（`useBackdropPress` 简化版） | ⚠️ 见偏差 2 |
| 滚动锁（页面偏移保持、gutter 占位） | 复用 `composables/useScrollLock` | ✅（composables 已登记 iOS 手势裁剪） |
| 焦点包含（Tab 不出 dialog；键盘逃逸拉回） | 复用 `composables/useFocusRegionContainment` | ✅ |
| 入场动画：方向位移 + scale；reduce-motion/coarse 变体；页面加载即打开不播 | keyframes 与 `--dialog-dir-*` 落点逐条翻译；`--settled` 关闭入场 | ✅ |

## 已登记偏差

1. **焦点返回链简化**：官方 `utils/focusReturn`（trackLayerFocus / restoreLayerFocus / LayerFocusRecord / trigger→anchor 兜底 / 移除后微任务修复）未移植；Vue 版实现「opener 捕获 + 关闭恢复 + 卸载修复简化」，缺少 IIFE/第二 document 与 ring 策略。影响：多 document（iframe/PiP）场景焦点归属。
2. **遮罩按压的层级规避**：官方统计「这次按压是否关掉了上层 auto popover / outside dismissal」，避免关掉宿主；Vue 版无 `outsidePress` 计数子系统，仅保留 target 判据（层内 popover 的按钮点击通常 target 不是 dialog，不影响常规场景）。
3. **`data-testid` prop 名前缀**：Vue 的 `defineProps` 会把 `data-testid` 归一为 `dataTestid`，组件内同时读取两种键名；DOM 输出与官方逐字符一致。
4. **DialogHeader 的 close 按钮 tooltip marker（已对齐，2026-11-25）**：Button 的 Tooltip/Layer 已接线，SSR 输出 `aria-describedby` + 惰性 `<template>` 哨兵；DialogHeader 透传 `tooltip` 文案。该分支依赖函数 prop，fixtures 禁止函数，DOM 级差异由单测覆盖。
5. **i18n close 文案（已接线，2026-11-25）**：`@astryx.dialog.close` 走共享 translator（`generated-english/Dialog/DialogHeader`），无 Provider 时英文 "Close"。

## 未覆盖 / 后续（GAP 依赖见 docs/09-known-gaps.md 与 docs/parity/temp-pending-triage.md）

- `useImperativeDialog`（官方命令式 dialog hook，返回 ReactNode element）未移植；Vue 版可用受控 `<Dialog>` + `v-model:is-open` 等价。
- 触摸入场 input hold（`holdEntranceInput`/`inputHold`）、toast outlet（`useModalOutlet`）、`ModalAnnounceProvider` 的模态内容播报（aria-live / inert 页面播报）。
- `LayerContentBoundary` / layer scoped context、`LayerDepthProvider` 的完整官方语义（Vue 版仅 `provideLayerDepth(useLayerDepth())`）。
- 官方 `layerClickBoundary` 的点击边界（阻断层内点击冒泡到层外处理器）；Vue 版仅输出 `data-astryx-layer-root` 标记。
- 退出动画保留（官方关闭即卸载，Vue 同；Drawer/BottomSheet 另实现了退出过渡）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。