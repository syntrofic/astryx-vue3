# Bottom Sheet Switcher

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Overlay / BottomSheet · 官方源码 `BottomSheet`（8553 行）

Deprecated: write each step as its own BottomSheet with isOpen, controlled by one state value that names the open step. Closing the top sheet and opening the next in the same update, from a control inside the open step, runs the same replace handoff (see BottomSheet, Replacing a sheet), with no sheetId and no switcher; a step changed from a control outside the flow (a page control, or code after focus left the step) closes and opens with ordinary push and pop motion. BottomSheetSwitcher keeps working until a future minor release removes it: a flow used on its own behaves as released (with three fixes: a toast raised from a step renders above the flow and can be pressed, under reduced motion its steps follow the reduced-motion rule, and a step with a hasAutoFocus field opens on that field in every browser), and a flow stacked with other sheets is one level of the stack (it recedes and is blocked when covered, shares the one scrim, and stands down from dismissal while covered). Modal and hasScrim={false} flows migrate the same way. Coordinates multiple BottomSheets as a mutually exclusive flow. One activeSheet ID selects the only interactive sheet; during a handoff, the new sheet enters above the inert previous sheet. If the new sheet is shorter, the previous sheet simultaneously moves down until their top edges align, then fades after both transforms complete. Each child sheet renders its own native <dialog>: a modal flow presents each sheet with showModal(), as a standalone modal sheet does, so the browser supplies modality (the page is inert and focus stays in the top-layer dialog, so both hold across a handoff) and the switcher holds the shared body scroll lock once for the whole modal flow. A no-scrim flow presents each sheet with show() inside the isolated flow wrapper of the switcher, which orders the step dialogs with local values; this differs from a standalone hasScrim={false} sheet, which is hosted in the top layer as a manual popover with no page-level z-index, and it is one reason to migrate. The switcher coordinates the rest: one scrim paints at a time, focus returns to the element that opened the flow, its ref, id, and data-testid resolve to the dialog hosting the active sheet, and its other dialog props and handlers apply to every sheet dialog.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `ref` | `Ref<HTMLDialogElement>` |  | `` | Ref resolved to the native dialog hosting the flow: the active sheet's dialog, which changes to the next sheet's on a handoff; the exiting sheet's through its exit; and, while the flow is closed, the dialog that hosted it last (or the first mounted sheet's). It is never null while a sheet is mounted, from the first commit on. id and data-testid render on this dialog only: a flow that mounts open carries them on the active sheet's dialog in server markup too; a flow that mounts closed carries them from the first commit's synchronous re-render on, and its server markup carries them on no element. Other dialog props apply to every sheet dialog. |
| `onCancel` | `(event: SyntheticEvent<HTMLDialogElement>) => void` |  | `` | Called before the switcher handles a native cancel request (Escape or the platform close). Attached to every sheet dialog; the browser raises cancel on the dialog it is presenting, the active sheet's. Calling preventDefault() keeps the controlled flow open. |
| `activeSheet` | `string \| null` | ✅ | `` | ID of the interactive BottomSheet, or null when the flow should close. Match a nested BottomSheet's unique sheetId; the previous sheet may remain visually present and inert while the new sheet enters, simultaneously align downward behind a shorter step, then fade away. |
| `onActiveSheetChange` | `(activeSheet: string \| null) => void` | ✅ | `` | Called with null when the active sheet dismisses according to its purpose. Child BottomSheets may use purpose='form' or purpose='required' to limit implicit dismissal while flow controls can still use the same state setter to switch sheets or close the flow. |
| `hasScrim` | `boolean` |  | `true` | Whether the sheet dialogs are modal. true presents each sheet with showModal() for a native ::backdrop, native focus containment, one body scroll lock held for the whole flow, and click-to-dismiss when the active BottomSheet has purpose='info'; only one backdrop paints at a time. false uses show() with no backdrop and leaves the page interactive; avoid transformed, contained, or clipping ancestors because a non-modal dialog remains in its containing context. |
| `children` | `ReactNode` | ✅ | `` | BottomSheets identified by unique sheetId values. |

**关键词**：`bottom sheet`、`switcher`、`multi-step`、`flow`、`wizard`

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# BottomSheetSwitcher 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` `src/BottomSheet/BottomSheetSwitcher.tsx`（1162 行）+
  `BottomSheetSwitcherContext.ts` + `BottomSheetSwitcher.doc.mjs`
- Vue 实现：`packages/core/src/components/BottomSheet/BottomSheetSwitcher.vue` +
  `BottomSheetSwitcher.context.ts`（fixtures/test 同目录；switcher 的 CSS 声明 `flow`/`flowNonModal`
  并入 `parity-css BottomSheet` 校验）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ⚠️（保留最小可用生命周期，官方已 deprecated）**

## 自动化结果（2026-11-24）

- `node scripts/parity/parity-dom.mjs BottomSheetSwitcher`：**fixtures ✅ 3 / ❌ 0**
  - fixtures 只覆盖 flow 包裹层 + 子节点结构（parity harness 的 slot schema 只能放 HTML 元素，
    无法在 fixtures 里嵌套 BottomSheet step）；step dialog 的 DOM 由 `BottomSheet.fixtures.ts` 覆盖。
- L3：`parity-css.mjs BottomSheet` 中 `flow`（display:contents）/ `flowNonModal`（fixed 隔离层、
  pointer-events/isolation/z-index）✅
- `node_modules/.bin/vitest run packages/core/src/components/BottomSheet`：switcher 用例 2/2 ✅
  （激活 step 呈现、切换 activeSheet、step 请求关闭 → onActiveSheetChange(null)）

## DOM 对照

- SSR：`<div class="astryx-bottom-sheet-switcher__flow">{children}</div>`（官方 flow 的稳定类只有
  StyleX 哈希，L2 归一化后为空；Vue 用内部类，不参与稳定类比较）。`hasScrim=false` 且 flow 可见时
  追加 flowNonModal 类（内部类）。
- 每个 step 的 DOM：`<dialog class="…"><div class="…" hidden>…panel…</div></dialog>`，
  hidden positioner 由 `:hidden="!isPresented"` 输出（与官方 SSR 一致，见 `BottomSheetSwitcher.fixtures.ts` 的 DOM 校验）。

## 已登记裁剪（官方能力 → Vue 状态）

| 官方能力 | 状态 |
| --- | --- |
| activeSheet 受控切换、每个 step 独立 `<dialog>` | ✅ 已实现（最小生命周期：激活 step 呈现/其余隐藏） |
| retained step 的 align/fade/exiting 过渡编排、跨 dialog scrim 交接 | ❌ 未移植（切换即切换，无保留面板与淡出） |
| 合成 close 事件、top-layer 重呈现、host dialog 的 id/ref 迁移 | ❌ 未移植 |
| BottomSheetSwitcherContext 的完整注册表（registerSheetElement/Dialog/Purpose、scrim owner、stackView…） | ⚠️ 仅保留 activeSheet/hasScrim/requestClose/getSheetPhase/isHostSheet/dialogProps |
| 与 bottomSheetStack 的嵌套排序 | ❌ 未移植 |
| switcher 的 className/style/xstyle 应用到 step dialog | ✅ 已实现 |
| onCancel / onKeyDown / onClick 的 dialog 级组合 | ⚠️ 仅 cancel 走「step 关闭」语义（Vue 版把 `onCancel` 保留在类型里，未转发原生事件） |

> 官方在 0.7.17 已把 `BottomSheetSwitcher` 标记为 **deprecated**：建议为每个 step 使用独立
> `<BottomSheet :is-open>`（官方注释说明独立写法覆盖同一 replace handoff 场景）。Vue 版因此只保证
> 「能切换当前 step」的最小行为，完整编排留给后续批次或迁移到独立 sheet 写法。

## 未覆盖 / 后续（GAP 依赖见 docs/09-known-gaps.md 与 docs/parity/temp-pending-triage.md）

- 完整 `BottomSheetSwitcherContext` 与 handoff 状态机
- 与 `bottomSheetStack` 的交互
- Host dialog 的 id/ref/data-testid 在 step 间迁移

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。