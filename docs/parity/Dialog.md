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
| 关闭时把焦点还给 opener（含组件在打开态被卸载） | 共享焦点返回链；卸载后执行微任务修复 | 源码已接，待交互验收 |
| Escape 经共享关闭栈：required `block`、form/info `close`；`cancel` 先 preventDefault 再按栈规则应答 | 复用 Layer 的 `useLayerDismissal`，`shouldDismissOnCloseRequest()` 同语义 | ✅ |
| 遮罩点击：pointerdown 与 pointerup 都落在 dialog 本身才关（purpose=info） | 共享 `useBackdropPress` 检测上下层关闭，避免同一次按压关掉两层 | 源码已接，待交互验收 |
| 滚动锁（页面偏移保持、gutter 占位） | 复用 `composables/useScrollLock` | ✅（composables 已登记 iOS 手势裁剪） |
| 焦点包含（Tab 不出 dialog；键盘逃逸拉回） | 复用 `composables/useFocusRegionContainment` | ✅ |
| 入场动画：方向位移 + scale；reduce-motion/coarse 变体；页面加载即打开不播 | keyframes 与 `--dialog-dir-*` 落点逐条翻译；`--settled` 关闭入场 | ✅ |

## 已登记偏差

3. **`data-testid` prop 名前缀**：Vue 的 `defineProps` 会把 `data-testid` 归一为 `dataTestid`，组件内同时读取两种键名；DOM 输出与官方逐字符一致。
4. **DialogHeader 的 close 按钮 tooltip marker（已对齐，2026-11-25）**：Button 的 Tooltip/Layer 已接线，SSR 输出 `aria-describedby` + 惰性 `<template>` 哨兵；DialogHeader 透传 `tooltip` 文案。该分支依赖函数 prop，fixtures 禁止函数，DOM 级差异由单测覆盖。
5. **i18n close 文案（已接线，2026-11-25）**：`@astryx.dialog.close` 走共享 translator（`generated-english/Dialog/DialogHeader`），无 Provider 时英文 "Close"。

## 未覆盖 / 后续（GAP 依赖见 docs/09-known-gaps.md 与 docs/parity/temp-pending-triage.md）

- 官方 `layerClickBoundary` 的点击边界（阻断层内点击冒泡到层外处理器）；Vue 版仅输出 `data-astryx-layer-root` 标记。
- 退出动画保留（官方关闭即卸载，Vue 同；Drawer/BottomSheet 另实现了退出过渡）。

`useImperativeDialog` 保留初始选项和每次 `show` 的选项合并。由 composable 管理开闭状态，返回响应式 `isOpen` 和可渲染的 `element`。

## API 签名审计（2026-11-26 交接复跑）逐符号证据

- **`useImperativeDialog`（`.` 与 `./Dialog` 两个导出位）**：审计列为 `unresolved`（待展开本地）。
  逐项核对结论：**解析器限制，非源码差异**。审计脚本无法展开 Vue 适配类型
  （`isOpen: ComputedRef<boolean>` ← 官方 `boolean` 快照；`element: ComputedRef<VNode>` ←
  官方 `ReactNode`），两者是登记的 Vue 适配（ADR-5/6）。运行时行为已逐行对齐
  `src/Dialog/useImperativeDialog.tsx`（96 行）：`show` 替换内容并合并
  options、`hide` 关闭、关闭只经 `onOpenChange(false)` 同步。
  **已修复的真实差异**：`element` 的 props 展开顺序——官方 JSX 中 `isOpen`/`onOpenChange`
  在前、`{...defaultOptions}`/`{...options}` 在后（后者覆盖前者），Vue 版原为相反顺序；
  已按官方顺序重写（`useImperativeDialog.ts`）。类型上 `DialogOptions` Omit 了这两键，
  类型化消费无观测差异。行为由 `Dialog.test.ts` 的 `useImperativeDialog` 用例覆盖
  （打开/替换内容/options 合并/Escape 同步/hide）。
- **`Dialog` / `DialogHeader`（SFC，4 个导出位）**：`unresolved` 属解析器限制
  （SFC 比对适配器未登记本族）。props 名/必选性已由属性审计独立核对；
  本轮修复严格模式 TS 错误：`style`/`attrs.style` 在 Vue 可为字符串，
  原 `toStyle` 调用类型不接受且运行时会把字符串错误展开为对象——两文件新增
  `mergeStyleValues`（对象合并、字符串按 Vue 数组语义保序拼接）。

## 主题 census 对齐（2026-11-28，oracle PartData 门禁）

- 内联预览路径（`.astryx-dialog__inline`）补上官方 inline path 的 `layerTextReset` + `layerStructureReset`（Dialog.tsx inline rendering path 组合 `layerTextReset.reset, layerStructureReset.reset, styles.inlineWrapper`）。
- `dialog-extra.css` 的焦点环只作用于模态路径 `.astryx-dialog:not(.astryx-dialog__inline)`：官方内联路径不组合 `focusOutlineProps`。AlertDialog 内联实例随之一致。

门禁：`scripts/theme-editor-preview/theme-editor-census-oracle-parity.test.mjs`（对照 `oracle-census.generated.json`）。
