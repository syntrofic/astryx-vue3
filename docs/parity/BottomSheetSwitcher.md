# BottomSheetSwitcher 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` `src/BottomSheet/BottomSheetSwitcher.tsx`（1162 行）+
  `BottomSheetSwitcherContext.ts` + `BottomSheetSwitcher.doc.mjs`
- Vue 实现：`packages/core/src/components/BottomSheet/BottomSheetSwitcher.vue` +
  `BottomSheetSwitcher.context.ts`（fixtures/test 同目录；switcher 的 CSS 声明 `flow`/`flowNonModal`
  并入 `parity-css BottomSheet` 校验）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ⚠️（保留最小可用生命周期，官方已 deprecated）**

## 自动化结果（2026-11-24）

以下为既有记录，本轮原生 cancel 接线未运行验收。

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
| retained step 的 align/fade/exiting 过渡编排、跨 dialog scrim 交接 | 已接保留面板、对齐、淡出、退场与 scrim 归属。反向切换重呈现已打开的旧 step，并按替换规则放置焦点。未执行本轮验收 |
| 合成 close 事件、top-layer 重呈现、host dialog 的 id/ref 迁移 | ❌ 未移植 |
| BottomSheetSwitcherContext 的完整注册表（registerSheetElement/Dialog/Purpose、scrim owner、stackView…） | 已接面板、宿主、align/fade 完成回调、scrim 归属与 focus opener。与其他原生 modal 复杂交错待收尾。 |
| 模态出口与栈位置 | 流程只有一个模态出口，跟随已呈现的活动 step；保留或退场 step 不供出口。切换时保留流程在同一文档中的栈位置。 |
| switcher 的 className/style/xstyle 应用到 step dialog | ✅ 已实现 |
| onCancel / onKeyDown / onClick 的 dialog 级组合 | ⚠️ 活跃 step 原生 cancel 先调用 `onCancel(event)`，允许 `preventDefault()` 阻止关闭。键盘和点击的组合事件待完整对齐。 |

> 官方在 0.7.17 已把 `BottomSheetSwitcher` 标记为 **deprecated**：建议为每个 step 使用独立
> `<BottomSheet :is-open>`（官方注释说明独立写法覆盖同一 replace handoff 场景）。Vue 版因此只保证
> 「能切换当前 step」的最小行为，完整编排留给后续批次或迁移到独立 sheet 写法。

## props API 差异（审计残留说明）

- **`dialogRef`（额外 prop）**：官方 `ref?: React.Ref<HTMLDialogElement>` 的 Vue 投影。
  官方 ref 解析为「当前宿主 dialog」（活动 step 的；退场期的退场 step 的；关闭后最后一个宿主）。
  Vue 模板 ref 拿到的是组件实例，故保留 `dialogRef` prop 承接 callback-ref / Ref 对象语义
  （含跨 step 迁移与 cleanup）；同时 `defineExpose({el, dialog})` 让模板 ref 拿到同一宿主。
  无官方同义 prop 可复用。

## 未覆盖 / 后续（GAP 依赖见 docs/09-known-gaps.md 与 docs/parity/temp-pending-triage.md）

- 完整 `BottomSheetSwitcherContext` 与 handoff 状态机
- 被外部原生模态覆盖时的实际顶层排序及重排后的焦点，仍待浏览器复核
- Host dialog 的 id/ref/data-testid 在 step 间迁移

Vue 实例的 `el` 与 `dialog` 跟随当前宿主，退出时仍指向退场面板。
