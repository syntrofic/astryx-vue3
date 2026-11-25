# Bottom Sheet

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Overlay / BottomSheet · 官方源码 `BottomSheet`（8553 行）

A mobile touch sheet that rises from the bottom edge, with animated entrance and exit, a grab handle, optional drag-to-resize snap points, and purpose-controlled dismissal. Like Dialog, it is a padded container: content starts at the theme's bottom-sheet padding (--spacing-4 by default), and a lone Section child or bleed children such as Table and Divider align against it. At the top the content always starts below the grab bar's 24px band, which is not padding a child escapes, so the first row never sits under the bar; scrolled content passes beneath it. A sheet always owns a native <dialog>; inside the deprecated BottomSheetSwitcher the switcher presents and closes that dialog as the flow moves between steps. In both modes, ref and shared DOM props target the visual panel <div>. Sheets stack: a sheet opened while another is open sits on top of it, the covered sheet stays mounted and recedes, and one scrim covers the page. A sheet that closes as another opens in the same update is replaced by it, with the step-to-step handoff a multi-step flow needs.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `isOpen` | `boolean` |  | `` | Whether a standalone sheet is open. Fully controlled; pair with onOpenChange. Omitted only inside the deprecated BottomSheetSwitcher, which drives its steps itself. |
| `onOpenChange` | `(isOpen: boolean) => void` |  | `` | For a standalone sheet, called when it requests an open-state change. Automatic calls follow purpose: info dismisses on Escape, scrim click, or swipe; form dismisses on Escape only; required never dismisses implicitly. Omitted only inside the deprecated BottomSheetSwitcher, which drives its steps itself. |
| `finalFocusRef` | `RefObject<HTMLElement \| null>` |  | `` | Optional explicit focus-return target for a standalone sheet. Use when the opener can remount or the active element is not a reliable trigger, such as an adaptive presentation switch. Always focused when the sheet closes on its own or last; when a modal sheet is still open beneath, focus returns into that sheet (to this element if it is inside it, else the revealed panel). Omitted only inside the deprecated BottomSheetSwitcher, which drives its steps itself. |
| `purpose` | `'required' \| 'form' \| 'info'` |  | `'info'` | Controls implicit dismissal behavior, matching Dialog. info allows Escape, scrim click, and swipe-to-dismiss. form protects entered data by blocking scrim click and swipe while allowing Escape. required blocks every implicit dismissal path and uses role='alertdialog'. Explicit controls may still update the controlled state. Works for standalone and BottomSheetSwitcher-managed sheets. |
| `sheetId` | `string` |  | `` | Deprecated with BottomSheetSwitcher: give each step its own standalone sheet with isOpen instead. Still works as released: the unique ID of this sheet inside a BottomSheetSwitcher, which opens it when activeSheet matches; omit isOpen and onOpenChange when sheetId is used. |
| `label` | `string` | ✅ | `` | Accessible label for the sheet. Required; the sheet has no built-in heading to derive a name from. |
| `children` | `ReactNode` | ✅ | `` | Sheet content in a scrollable area. The named body is keyboard reachable while overflowing. Forward Tab entry may move directly to the first native link or button; input controls, composite widgets, and nested scroll areas retain the body stop. Shift+Tab from a delegated first child skips the body. Fitting content adds no body stop. The internal observed content box preserves block flow and percentage heights. If it includes a text-entry control that can bring up the mobile keyboard, use height='tall' and keep the sheet fully expanded while editing. |
| `padding` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Internal padding of the sheet content using the spacing scale, matching Dialog. When omitted, uses the theme default for bottom sheets (--spacing-4 unless the theme sets padding on bottom-sheet). A lone Section child escapes the padding, and bleed children such as Table and Divider compensate against it. Use 0 for edge-to-edge content that supplies its own inset. Whatever the padding, the block-start inset is never less than the grab bar's height (--spacing-6), so resting content starts below the bar. |
| `height` | `'hug' \| 'capped' \| 'tall' \| number \| string` |  | `'capped'` | How tall the sheet is. Named budgets: 'hug' fits its content up to 92% of the viewport, 'capped' is a scrolling mid-height panel (~62%), and 'tall' is a pinned near-full panel (~92%) for content that streams in. Or pass a number (px) / CSS length for a custom budget. Give snapPoints to let the user drag between heights. On shorter viewports the sheet fills the available height. Only a fully expanded 'tall' sheet provides mobile-keyboard accommodation: it stays put and scrolls each focused control above the keyboard. Hug, Capped, numeric and CSS-length heights never do, and a Tall sheet stops doing it the moment the user drags it to a shorter detent, resuming when they drag it back. Outside that state the sheet neither moves nor adds keyboard scroll space. A TextInput, TextArea or NumberInput in it is scrolled above the keyboard by a scroller in the sheet when that scroller can bring it there; otherwise the page brings it into view, which on iOS can shift the whole page. In Firefox for Android, where the page cannot scroll further, the field can stay under the keyboard. This accommodation applies where the visual viewport shrinks for the keyboard, as in Safari on iOS, Firefox for Android and Chrome on Android, where the sheet places the focused control just above the keyboard as it comes up, and the control rides the rest of Gboard’s slide up, and the slide down after it loses focus; a hide Chrome reports late, such as Back, rides down from Chrome’s report (`astryx docs browser-support`). |
| `snapPoints` | `ReadonlyArray<number \| string>` |  | `` | Extra heights the sheet can rest at when dragged; its own height is always the tallest stop, and omitting this gives a sheet that only opens and closes. Each stop is the sheet's visible height: a number is a viewport fraction (0.5 is half the screen), '50%' the same in CSS, '320px' an absolute length. A stop of a quarter of the sheet or less is a peek: it slides away instead of reflowing, and thins the scrim. |
| `hasScrim` | `boolean` |  | `true` | For a standalone BottomSheet, whether to render a scrim, the semi-transparent overlay that covers and blocks the background. true (default) uses showModal(): top layer, native focus containment, ::backdrop scrim, body scroll lock, and tap-scrim-to-dismiss when purpose='info', with the background inert. A scrim sheet also takes part in stacking (see Stacking below). false presents the sheet in the top layer as a manual popover (below the Popover API support floor, show() in page stacking order as a reduced fallback) with no scrim, no focus trap and no scroll lock, leaving the page behind interactive and scrollable; a no-scrim sheet neither stacks nor is stacked on, but no-scrim steps replace each other with the same handoff. A no-scrim sheet shown while a modal (a scrim sheet or a Dialog) that does not contain it is open is inert under that modal and stays beneath it (show(), no page-level z-index) until that modal has gone, then enters the top layer; a modal mid-exit counts as gone, and rendered inside the modal the sheet enters the top layer at once. In a multi-step flow, set hasScrim the same on every step. |

**关键词**：`bottom sheet`、`sheet`、`mobile`、`touch`、`drag`、`swipe`、`snap point`、`detent`、`resize`、`dismiss`、`grab handle`、`dialog`、`overlay`、`modal`、`form`、`mobile keyboard`、`visual viewport`

## Vue 用法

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
| `label`（必填）/ `height`（默认 'capped'）/ `snapPoints` / `hasScrim`（默认 true）/ `purpose`（默认 info）/ `padding` / `finalFocusRef` | 同名 props |
| `children` | 默认插槽 |
| `className` / `style` / `xstyle` | 同名 props（落在 panel 根元素，与官方一致） |
| `ref`（转发到 panel div） | `defineExpose({el(), dialogEl})` |
| 其余原生属性（`aria-*` / `data-*` / `id`） | attrs 透传到 panel 根元素 |

`BottomSheetSwitcher`：`activeSheet`（string|null）+ `onActiveSheetChange` + `hasScrim` + 插槽（多个 step）。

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

## 一致性

# BottomSheet 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` `src/BottomSheet/`：`BottomSheet.tsx`（1384 行）+
  `BottomSheetPanel.tsx`（1375）+ `bottomSheetStack.ts`（2017）+ `useSheetGestures.ts`（2086）+
  `snapOffsets.ts`（245）+ `BottomSheetEdgeTint.tsx` + `BottomSheet.doc.mjs`
- Vue 实现：`packages/core/src/components/BottomSheet/`（`BottomSheet.vue` / `BottomSheetPanel.vue` /
  `BottomSheetSwitcher.vue` / `.types.ts` / `snapOffsets.ts` / `BottomSheetSwitcher.context.ts` /
  `useSettledOpen.ts` / `.fixtures.ts` / `.test.ts` / `index.ts` / `README.md`）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（核心 + 多 sheet 堆叠/让位/单一 scrim 交接）**；
  手势与 replace handoff 按官方范围裁剪并登记
- 覆盖：fixtures 12 条：default / closed / height(hug·tall·数字) / snapPoints（0.5、'320px'、'50%'）/
  hasScrim=false / purpose(form·required) / padding(0·2) / className

## 自动化结果（2026-11-24）

- `node scripts/parity/parity-dom.mjs BottomSheet`：**fixtures ✅ 12 / ❌ 0**
- `node scripts/parity/parity-css.mjs BottomSheet`：**keys 44 · ✅ 40 · ⚠️ 4
  · ⚠️ 声明面占位 3 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
  - 堆叠实现后 `positionerStackMotion` / `positionerReceded1` / `positionerReceded2`
    由占位转为实际消费（✅）；`sheet` / `sheetClosingCrossFade` / `scrimClosing`
    的 cross-fade/关闭时机声明仍为占位（replace/close-cross-fade 未移植）。
  - ⚠️ `handleBar` / `tallKeyboardContent` 的 `content`：官方 spec 归一为空字符串，而我们声明的
    `content: ''` 原始值仍带引号（parity 工具对「官方空值」无法等价匹配；声明本身是官方同值）。
  - ⚠️ `keyboardInset`：官方动态值 `inset` → `var(--astryx-bottom-sheet-keyboard-inset)`（ADR-4 已批准模式）。
- `node_modules/.bin/vitest run packages/core/src/components/BottomSheet`：**24/24 ✅**（含 `snapOffsets` 纯函数、拖拽用例、stub visualViewport 的 tall sheet 键盘 inset 用例，以及 W10-A06 新增的 2 例键盘 ride：Gboard show/hide slide + iOS UIKit 键盘 spring）
- `node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json`：本组件文件无错误

## DOM 对照（官方 SSR 结构逐节点复刻）

```
<dialog aria-label data-astryx-layer-root [popover="manual"] [role="alertdialog"]>   ← 无稳定类名（官方只有哈希类）
  <div tabindex="-1" class="astryx-bottom-sheet" style="--_sheet-budget:62dvh;--_sheet-reserve:48px">
    <div class="astryx-bottom-sheet-handle" style="touch-action:pinch-zoom;cursor:grab" aria-hidden="true" />
    <div role="group" aria-label={label} data-scroll-axis="both" data-scroll-inline-start/end
         data-scroll-block-start/end="true" style="--x-overflowX:auto;--x-overflowY:auto;overscroll-behavior-x/y:auto">
      <div data-scroll-content="">{children}</div>
```

- 高度预算：`--_sheet-budget` = hug/tall → 92dvh，capped → 62dvh，数字 → px；`--_sheet-reserve` = 48px（SSR 无触摸指针时的 MIN_RESERVE）。
- `data-scroll-*` 与 body 内联文本溢出变量按官方 SSR 形态输出；滚动区溢出测量（useScrollableArea）未移植，恒为 `true`。
- `hug` 面板：`height: fit-content` + `max-height: calc(92dvh + reserve)`；其余用 `calc(budget + reserve)`。

## a11y / 焦点行为对照

| 官方行为 | Vue 版 | 结果 |
| --- | --- | --- |
| 模态：`showModal()` + `::backdrop` + 页面 inert + 焦点包含 + 滚动锁；非模态：`showPopover('manual')` | 同左 + 无原生 API 回退 `open` 属性 | ✅ |
| `aria-label=label`；required+modal → role=alertdialog；aria-modal 只在打开时 | 同左 | ✅ |
| 打开后聚焦 panel（tabindex=-1）；关闭把焦点还给 opener/finalFocusRef | 同左（简化 focus return） | ✅ |
| Escape 交给共享关闭栈；required 吞键；`cancel` preventDefault 后按栈规则 | 复用 Layer `useLayerDismissal` | ✅ |
| scrim 点击：purpose=info；点击目标是 dialog 本身 | 同左 | ✅ |
| 服务端/水合首帧关闭；水合后首次打开「静默」 | `useIsHydrating` + `useSettledOpen` | ✅ |
| 关闭先播退出过渡（panel `--closing`），结束后离开原生宿主 | `waitForExit`（transitionend/transitioncancel + 300ms 背压） | ⚠️ 简化 |
| **snapPoints 吸附**：官方 useSheetGestures 支持多 detent（视口比例/px/百分比）、去重、peek、速度弹簧、橡皮筋、滚动区联动布局高度 | Vue 版移植 `snapOffsets.ts` 纯函数（validity/resolve/detents/nearest/peek/scrim 计算），panel 实现「跟手位移 + 松手吸附最近 detent / 超阈值关闭」 | ⚠️ 部分 |
| 拖拽跟手、抓握条 `touch-action: pinch-zoom; cursor: grab`、`aria-hidden` | 同左（pointer 事件实现） | ✅（简化手势） |
| 多次 sheet 堆叠（recede/covered/让位、scrim 交接、replace handoff） | 已移植核心：`bottomSheetStack.ts`（host 注册 / 打开顺序 / top·covered·depth 视图 / 让位类 / 单一 scrim 与交接 / 顶层顺序校正 / covered sheet inert）；replace handoff、按压来源判定、closing group 未移植 | ⚠️ 部分 |
| useMobileKeyboard（tall 键盘 inset / ride）、BottomSheetEdgeTint 真实渐变 | **inset + ride 已接线**：tall sheet 订阅键盘高度，在滚动区内容末尾预留 inset（`--astryx-bottom-sheet-keyboard-inset` + `--keyboard-inset` 类），并 reveal 聚焦控件；reveal 滚动由内容骑 Gboard 的 show slide 曲线，hide slide 期间保留 inset 并让内容骑回静止位置、slide 结束后一次性提交；无 guide 的触摸浏览器走 `KEYBOARD_SPRING`。BottomSheetEdgeTint 仅保留官方 tint 声明 | ⚠️ 部分（EdgeTint/手势余量） |

## 已登记偏差

1. **拖拽/吸附为简化实现**：无速度弹簧（springs.sheetDismissSwipe）、无 layout-height 联动
   （scroll preservation）、无橡皮筋过度滚动、无 peek 状态下的 scrim 曲线；只保留
   「跟手 translateY + 最近 detent 吸附 + 超阈值 dismiss」。
2. **body 的 `data-scroll-*` 恒为 true**：`useScrollableArea` 的溢出测量未移植（SSR 与官方一致，运行时不会随内容溢出更新）。
3. **`--_sheet-reserve` 恒为 48px**：官方在触摸指针下按视口 40% 扩展预留（橡皮筋空间）；Vue 版用 MIN_RESERVE，避免未移植的橡皮筋逻辑出现错误偏移。
4. **堆叠核心已移植，replace 未移植**：多模态 BottomSheet 同开时按打开顺序堆叠：
   上层置顶、下层 `data-sheet-stack="covered"` + 后退（`--receded-1/2` + stack-motion）
   + inert/aria-hidden，只有顶层 backdrop 可见（scrim 交接立即生效）；Escape 只关顶层。
   仍缺官方 `bottomSheetStack` 的 replace handoff（一个 sheet 关闭、另一个在同一提交
   打开时的让位/对齐/淡化与 opener 交接）、按压来源判定（`PRESS_ACTOR_WINDOW_MS`）、
   closing group、deferred non-modal top-layer。滚动锁仍按模态计数。
5. **`content` 空值 ⚠️**：parity 工具无法把官方空字符串与声明值等价（见上）。
6. **tint**：仅保留官方 tint 元素的声明与存在性（`mask-image: linear-gradient(transparent, transparent)`）。
7. **useMobileKeyboard（W9-softkb）**：`composables/useMobileKeyboard` 已接线到 `BottomSheetPanel`
   （`move:'ride'`、`inset:true`、48px clearance，`height==='tall'` 且面板呈现时启用：
   - 键盘上报时计算 `inset = body.bottom − (键盘上沿 − 48)`，写到内容盒内联
     `--astryx-bottom-sheet-keyboard-inset`，内容盒加 `astryx-bottom-sheet__content--keyboard-inset`
     （官方 `styles.keyboardInset` 的 `::after` block-size）；
   - 聚焦文本控件 reveal 进键盘上方安全带；键盘落下时清 inset 并恢复 body 滚动位置；
   - 拖拽开始时 dismiss 键盘。
   **W10-A06 起 ride 已接线**（`packages/core/src/motion/` + `composables/rideKeyboard.ts`）：
   - Gboard show slide：`scrollControlIntoSafeArea` 立即落位滚动区，内容先画回旧位置，
     再按 `getKeyboardLayoutGuide` 发布给这次 transition 的 slide 曲线（Gboard `showMs 267` /
     `showCurve [0.1,0,0,1]`）骑到新位置；
   - Gboard hide slide：slide 期间保留 inset（`isHoldingHide`），内容按 `hideMs 167` /
     `hideCurve [0.3,0.1,0.2,0.9]` 骑回静止滚动位置，slide 结束后一次性提交 inset/滚动；
   - 无 guide 的触摸浏览器（iOS Safari / Firefox for Android）：键盘消失上报后用
     `KEYBOARD_SPRING`（mass 1 / stiffness 555.0265 / damping 47.118）骑回，落定再提交；
   - Reduce Motion 由共享 animator 政策接管（粗指针 200ms 交叉淡化 / 细指针立即）。
   **仍缺**：`isExpanded` 用「未处于入场 + 非 hidden」近似官方 `settledOffset === 0`
   （Vue 面板未跟踪 detent 的 settled offset）；document scroll 回滚、
   Resize/MutationObserver 重新 reveal、reveal-pan 观测、手势速度弹簧/橡皮筋仍未移植。
   见 `docs/parity/composables.md` §4/§6。

## 未覆盖 / 后续（GAP 依赖见 docs/09-known-gaps.md 与 docs/parity/temp-pending-triage.md）

- `bottomSheetStack.ts` 的 replace handoff / 按压来源判定 / closing group / deferred
  non-modal top-layer（堆叠、让位、scrim 交接、top-layer 顺序校正已实现）
- `useSheetGestures.ts` 的手势全量（速度、滚动联动、keyboard/focus 协调）
- `BottomSheetEdgeTint` 的动态渐变、`ModalAnnounceProvider`、`useModalOutlet`、input hold
  （`useMobileKeyboard` 的 inset/reveal/ride 均已落地，见偏差 7；手势速度弹簧/橡皮筋仍缺）
- `useScrollableArea` 的溢出/键盘可达测量

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。