# Alert Dialog

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Overlay / Dialog · 官方源码 `AlertDialog`（770 行）

A modal dialog that asks the user to confirm a destructive action.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `isOpen` | `boolean` | ✅ | `` | Whether the dialog is open. |
| `onOpenChange` | `(isOpen: boolean) => unknown` | ✅ | `` | Visibility change callback. |
| `title` | `string` | ✅ | `` | Dialog title. Linked via aria-labelledby. |
| `description` | `string` | ✅ | `` | Consequence description. Linked via aria-describedby. |
| `actionLabel` | `string` | ✅ | `` | Action button label. |
| `onAction` | `() => unknown` | ✅ | `` | Called when action button is clicked. Does NOT auto-close. |
| `cancelLabel` | `string` |  | `'Cancel'` | Cancel button label. |
| `actionVariant` | `ButtonVariant` |  | `'destructive'` | Action button variant. |
| `isActionLoading` | `boolean` |  | `` | Shows loading spinner on the action button. |
| `width` | `number \| string` |  | `400` | Requested dialog width. Dialog preserves this preferred width and clamps it to the container and dynamic viewport with token gutters. Without one, a phone (a compact window under a coarse primary pointer) gets the iOS alert width, 320, in every theme. |
| `isInline` | `boolean` |  | `false` | Renders alert dialog content inline without modal behavior. For documentation previews and showcases only. Not being a modal, the inline path renders role="group" instead of role="alertdialog". |

**关键词**：`alert`、`alertdialog`、`confirm`、`confirmation`、`destructive`、`delete`、`modal`、`dialog`、`imperative`

## Vue 用法

# AlertDialog — 告警确认框

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/AlertDialog/`
  （`AlertDialog.tsx` 364 行、`useAlertMotion.ts` 313、`useImperativeAlertDialog.tsx`、`index.ts`、`AlertDialog.doc.mjs`）
- Vue 实现：本目录（`AlertDialog.vue` / `AlertDialog.types.ts` / `AlertDialog.fixtures.ts` /
  `AlertDialog.test.ts` / `index.ts`）
- 一致性：DOM ✅ / 样式 ✅ / 行为 ✅（触摸运动等裁剪见 `docs/parity/AlertDialog.md`）

## 用法

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {AlertDialog} from '@syntrofic/core/AlertDialog';
const open = ref(false);
async function remove() {
  await deleteItem();
  open.value = false;
}
</script>

<template>
  <AlertDialog
    :is-open="open"
    title="Delete item?"
    description="This action cannot be undone."
    action-label="Delete"
    @open-change="open = $event"
    @action="remove" />
</template>
```

## API 映射（官方 React → Vue）

| 官方 | Vue |
| --- | --- |
| `isOpen` + `onOpenChange` | `isOpen` prop + `onOpenChange` 函数 prop（`@open-change` 归一为同名 prop） |
| `title` / `description` | 同名 string props；富内容可用 `title` / `description` 插槽 |
| `cancelLabel`（默认 'Cancel'）/ `actionLabel` / `actionVariant`（默认 destructive）/ `isActionLoading` / `onAction` | 同名 props（`onAction` 为函数 prop，`@action` 可用） |
| `width` / `isInline` | 同名 props |
| `data-testid` | attrs 透传（Dialog 根元素显式输出；注意 Vue 对 `data-testid` prop 的 camelCase 归一） |
| `useImperativeAlertDialog` | TEMP-PENDING（未移植；用受控 AlertDialog 替代） |

## 行为要点

- 内部组合 `<Dialog purpose="form">`：Escape = cancel，遮罩点击不关闭，required 语义不适用（官方同）。
- `role="alertdialog"`（内联预览路径 `role="group"`，不承诺 modality）；`aria-labelledby` /
  `aria-describedby` 指向内部 h2 / span，id 由 `useLayerId` 生成（React 同形，L2 归一化）。
- 初始焦点钉在 Cancel（`data-autofocus="true"`，least destructive），不受小屏视觉顺序影响。
- 小屏（≤640px）：动作按钮 100% 宽 + 上下堆叠、动作在 Cancel 之上；SSR 为桌面布局。
- 内部 DOM 与官方 SSR 逐节点一致（Layout/LayoutContent/LayoutFooter/Stack/Button 结构由本组件复刻，
  含官方 StyleX `x-default-marker` 类名）。

## Layer 复用

- 无直接调用：关闭栈/滚动锁/焦点/`aria-modal` 全部由内部 `<Dialog>` 提供（复用 `useLayerId` 生成 id）。
- 官方 `themeProps('alert-dialog')` 的稳定类 `astryx-alert-dialog` 合并到 Dialog 根元素。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）（详见 docs/parity/AlertDialog.md）

- `useAlertMotion`（触摸 1.2x 缩放/Fade 退出/input hold）、`PressGroupContext` /
  `useActionGroupTracking`（组按压高亮）。
- `useTouchPresentation` 用 media query（`any-pointer: coarse` + `max-width: 640px`）近似。
- Layout 组件族**已移植**（`components/Layout`，含 `layout.css`）；但 `AlertDialog` 目录的 L3 只允许
  `Text.json` 的声明参与，`.astryx-layout*` 的布局声明不在本组件 spec 内（结构类名与 data 属性已与官方一致）。
- i18n 文案（Cancel 等默认英文）。

## 一致性

# AlertDialog 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` `src/AlertDialog/AlertDialog.tsx`（364 行）+ `useAlertMotion.ts`（313）+ `index.ts` + `AlertDialog.doc.mjs`
- Vue 实现：`packages/core/src/components/AlertDialog/`（`AlertDialog.vue` / `.types.ts` / `.fixtures.ts` / `.test.ts` / `index.ts` / `README.md`）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**（触摸运动等见裁剪）
- 覆盖：fixtures 9 条：default / cancelLabel / actionVariant=secondary / isActionLoading / width 字符串 / width 数字 / inline / className / data-testid

## 自动化结果（2026-11-24）

- `node scripts/parity/parity-dom.mjs AlertDialog`：**fixtures ✅ 9 / ❌ 0**
- `node scripts/parity/parity-css.mjs AlertDialog`：**keys 4 · ✅ 4 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
- `node_modules/.bin/vitest run packages/core/src/components/AlertDialog`：**11/11 ✅**
- `node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json`：本组件文件无错误

## a11y / 焦点行为对照

| 官方行为 | Vue 版 | 结果 |
| --- | --- | --- |
| 组合 `Dialog`（purpose="form"）+ role=alertdialog；inline 路径 role=group | 同左（Dialog 组合 + `:role`） | ✅ |
| `aria-labelledby` / `aria-describedby` 指向内部 h2 / span | 同左（`useLayerId` 生成 React 同形 id，L2 归一化后一致） | ✅ |
| 初始焦点钉在 Cancel（`data-autofocus`，耐久于 footer 顺序变化） | 同左：Cancel Button 带 `data-autofocus="true"`，Dialog 打开后聚焦 | ✅ |
| Escape = cancel；遮罩点击不关闭（purpose=form） | 同左（Dialog 关闭栈 + 遮罩规则） | ✅ |
| action 点击不自动关闭（由调用方 onOpenChange 决定） | 同左（`@click` 只调 `onAction`） | ✅ |
| 小屏（≤640px）动作按钮上下堆叠、动作在上、Cancel 在下 | 同左（`useMediaQuery('(max-width: 640px)')`；SSR false） | ✅ |
| 手机 + 粗指针默认宽 320，否则 400；显式 width 优先 | 同左（`useMediaQuery('(any-pointer: coarse)')` 近似 useTouchPresentation） | ⚠️ 见偏差 2 |
| 触摸呈现：1.2 倍缩放入场、退出缩放淡出、input hold、按压组高亮 | 未移植；`touchMotion` / `trackingRow` 的 CSS 声明与类名/Touch 判定已输出 | ❌ 见裁剪 |

## 内部 DOM 复刻说明

官方内部用 `Layout` / `LayoutContent` / `LayoutFooter` / `Stack` / `Button`（`Layout` 组件族尚未移植）：
Vue 版在本组件内复刻其 SSR 结构，L2 逐节点一致：

```
<dialog role=alertdialog aria-labelledby aria-describedby class="astryx-dialog astryx-alert-dialog">
  <div class="astryx-dialog__inner">
    <div class="astryx-layout" data-height="fill">
      <div class="x-default-marker …">                ← 官方 stylex.defaultMarker 类名（L2 稳定类比较需要）
        <div class="…">                                 ← Layout middle row
          <div class="…">                               ← Layout content stack item
            <div class="astryx-layout-content" data-container="dialog"> h2 + span
        <div class="astryx-layout-footer" data-container="dialog"> Stack(cancel, action)
```

> `x-default-marker` 是官方 StyleX `defaultMarker` 的类名（非哈希形态），L2 会当作稳定类比较，
> 因此 Vue 版必须逐字符复刻。官方 `Layout` 的布局 CSS 未移植，`.astryx-layout*` 当前只有结构类名，
> 视觉留白等由后续 Layout 批次补齐（不影响 DOM/声明级验收）。

## 已登记偏差

1. **Layout 布局 CSS 未移植**：`AlertDialog.json` 只把 `Text.json` 列为 importedStyleModules，
   本目录 SFC 不能声明 Layout/Stack 的布局属性（否则 L3 判「多余属性」）。因此
   `.astryx-layout` 的 flex/margin/padding 视觉声明暂缺，等 Layout 组件批次统一提供。
2. **useTouchPresentation 近似**：官方用触摸能力 + 紧凑窗口组合判定；Vue 版用
   `(any-pointer: coarse)` + `(max-width: 640px)` media query 近似（SSR 均为 false，与官方一致）。
3. **PressGroupContext / useActionGroupTracking**：按压组追踪未移植（`trackingRow` 的
   touch-action 已按 isTouch 输出，但组高亮绘制缺失）。
4. **useAlertMotion**：触摸缩放/淡出、退出后置关闭（isPresented 保持）、input hold 未移植；
   因此 `isPresented` 直接用受控 `isOpen`（触摸设备上关闭会立即卸载而非先播退出动画）。
5. **useImperativeAlertDialog**（命令式 API）未移植，见 README。

## 未覆盖 / 后续（GAP 依赖见 docs/09-known-gaps.md 与 docs/parity/temp-pending-triage.md）

- `useImperativeAlertDialog`
- `useAlertMotion` 的 animator（createMotionEngine/progress/themeTiming 子系统）
- `PressGroupContext` / `useGroupPressTracking`
- `ModalAnnounceProvider` / `useModalOutlet`（随 Dialog 一并裁剪）


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**修复前**：1/9 ❌ `inline` 官方 400×128 vs Vue 400×112。

**根因**：官方 `AlertDialog` 用 `<Layout content={<LayoutContent>…} footer={<LayoutFooter>…} />`，
由 Layout 的 **container block-bleed** 机制把 dialog 的 16px padding 换成 Layout 外层负 margin +
`height: calc(100% + padding)`（内容 64+64、负 margin 32、内层 padding 32 加起来恰为 128）。
Vue 版此前手写复刻了 Layout 的 DOM 骨架（`.astryx-layout` + 内部 marker 类），但没接上
block-bleed / LayoutContent / LayoutFooter 的 padding 链路 → LayoutContent 无 padding（64→48）、
footer 无 padding（64→32），整体少 16px。

**修法**：`AlertDialog.vue` 改为直接组合已移植的 `<Layout>` / `<LayoutContent>` / `<LayoutFooter>`
（与官方同构，Layout 的 block-bleed 与容器 padding 机制自动生效）。消费点显式补
`data-container="dialog"`：官方 LayoutContent/LayoutFooter 会从 Dialog 的 container context 输出该属性，
我们的 Layout 组件尚未输出（已在 §未覆盖 登记为上游待补）。

**修复后**：9/9 ✅、最大差异率 0.000%；`parity:dom` 9/9 ✅。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。