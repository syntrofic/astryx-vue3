# Tokenizer 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core@0.7.17/src/Tokenizer/`
  （`Tokenizer.tsx` **2573 行**、`TokenizerBottomSheet.tsx` 1129、`useEndLaneReserve.ts` 147、
  `TokenizerClearAllMessageContext.ts`、`TokenizerItemRemovableContext.ts`）+ `Tokenizer.doc.mjs`（908 行）
- Vue 实现：`packages/core/src/components/Tokenizer/`
  （`Tokenizer.vue`、`Tokenizer.types.ts`、`Tokenizer.fixtures.ts`、`Tokenizer.test.ts`、`index.ts`、`README.md`）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（inline popover 呈现 + bottom-sheet 呈现含二次确认 /
  渐进长列表 / busy 与结果数播报 + 受控/非受控 + 输入/退格/粘贴 + 折叠）**

## 覆盖

fixtures 20 条（`parity:dom` 输入）：

| 分组 | fixtures |
| --- | --- |
| 空态 | `default`、`placeholder`、`label-hidden`、`width-string`、`caller-aria-labelledby` |
| 尺寸 | `size-sm`、`size-lg`（+ 默认 md） |
| 禁用 | `disabled`、`tokens-disabled` |
| 状态 | `status-error`（attached + 消息）、`status-warning-detached` |
| Field 连线 | `description-required`、`description-optional` |
| token 列表 | `tokens`、`tokens-size-sm`、`tokens-size-lg`、`tokens-with-placeholder`、`html-name`、`max-entries` |
| 折叠溢出 | `overflow-inline`（`tokenOverflowBehavior="unfocusedInline"`，SSR 折叠为 “+3 more”） |

单测 48 条（`vitest run packages/core/src/components/Tokenizer`；35 主路径 + 7 呈现契约 +
6 sheet 行为契约）覆盖：SSR 结构/枚举、token
删除按钮 aria、三种 status、description/required 连线、`htmlName` 隐藏 input、受控 + 非受控 +
`v-model:tokens`、Backspace 删除、禁用、聚焦 bootstrap → 点击结果追加、`hasCreate` 的
“Create …” 行、`hasCreate` 无结果时 Enter 直接创建、已选项过滤、粘贴拆分、`hasClear` 清空、
`onFocus`/`onBlur`、expose。

## 自动化结果

- `node scripts/parity/parity-dom.mjs Tokenizer`：**fixtures ✅ 20 / ❌ 0 · 组件 1/1**
  （bottom-sheet 呈现接入后无回退）
- `node scripts/parity/parity-css.mjs Tokenizer`：**keys 57 · ✅ 57 · ⚠️ 0 ·
  ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
- `node_modules/.bin/vitest run packages/core/src/components/Tokenizer`：**48/48 ✅**
  （35 主路径 + 7 呈现契约 + 6 sheet 行为契约：渐进长列表（50 行批次 / 滚动与焦点
  触发）、Clear all 二次确认、脏 draft 关闭二次确认、busy/结果数播报）
- `vue-tsc --noEmit -p packages/core/tsconfig.json`：**0 error**（含 Tokenizer/Typeahead
  及其依赖闭包）。
- `node scripts/audit-contract.mjs`：见交付汇报（6 件套齐全）

## DOM / aria 对照结论

- Field 外壳逐节点对齐：`<label for=inputId>` + 控件槽 + attached 状态消息；`description` /
  `status.message` 的 id 经 `aria-describedby` 连到 combobox input（与官方显式 props 连线一致，
  官方无 FieldContext）。
- 字段盒：`<div role="group" aria-label={label} class="astryx-tokenizer" data-size data-status
  data-disabled>`；`themeProps('tokenizer', {size, status, disabled})` 的 data-* 逐字符一致；
  `themeProps` 的 nullable 值不输出（与官方同）。
- combobox input（复用 `BaseTypeahead`）：`role="combobox"` + `aria-expanded` + `aria-controls`
  + `aria-autocomplete="list"`；`aria-labelledby`（仅调用方传入时）+ `aria-describedby`
  （description / 状态消息 / 禁用原因）+ error 时 `aria-invalid` + `aria-required`。
- token 列表：默认 `Token`（复用）在字段盒内按选择顺序渲染；每个 token 的删除按钮是
  `<button aria-label="Remove {label}" data-astryx-token-remove>`（官方 Token 契约）；
  `renderToken` / `#token` 时官方用 `<span>` 包裹自定义内容（Vue 同）。
- 官方 **popover 呈现没有 `role="list"`**：token 列表在 popover 里是普通内联子元素，字段盒是
  `role="group"` + `aria-label`；`role="list"` / `role="listitem"` / `role="checkbox"` 只出现在
  **bottom-sheet 呈现**的结果行里（`TokenizerBottomSheet.tsx` 964 行起），该呈现未移植
（见 G1/G5 缺口）。本实现按官方源码复刻
- 尾部队列：`idleSpinner` 占位（`role="img" aria-label="Loading" aria-hidden="true"`）+
  `endContent` + Clear all + 状态图标；达到 `maxEntries` 或折叠时 input 走 `inputAtMax`。
  Clear all 是官方共享 `Field/InputClearButton`（稳定主题 target `.astryx-input-clear-button` /
  `.astryx-input-clear-icon`、CLEAR_BUTTON_HIT_AREA 命中带、本地化 "Clear" tooltip），
  点击 `stopPropagation` 后 `handleClearAll`（官方 Tokenizer.tsx 同款）。
- `htmlName`：每个选中项一个 `<input type="hidden" name value=item.id>`（禁用时不提交）。

## 与官方的偏差（登记）

1. **bottom-sheet 呈现（已补齐主要交互，剩余细节见下）**：
   `presentation` 三个取值经 `packages/core/src/composables/useAdaptivePresentation.ts`
   解析（固定呈现不订阅媒体查询、SSR 快照为 popover）；
   `presentation="bottom-sheet"`（或 adaptive 在紧凑粗指针下）渲染官方 sheet trigger
   字段（`aria-haspopup="dialog"` / `aria-expanded` / 展示态 token / end lane），按需挂载
   `TokenizerBottomSheet.vue`：顶部搜索框、`role="list"` 内 `role="checkbox"` 行、
   create 行、空态、固定页脚 Clear all / Save、draft + Save 一次性提交、焦点归还与
   presentation 切换 handoff。对应 styleKeys（`body`/`searchRow`/`list`/`row`/`footer`/…）
   从「声明面占位」变为实际消费。
   - **二次确认**（官方 `SheetConfirmation`，共享实现见
     `components/BottomSheet/SheetConfirmation.vue`）：Clear all 先确认（取消保留、
     确认清空并播报 "All items removed"、焦点回 Clear all）；脏 draft 的 swipe /
     scrim / Escape 关闭先确认（Keep editing 保持打开 / Discard changes 丢弃）；
   - **渐进长列表**（官方 FR21）：首屏 50 行（`LIST_RENDER_BATCH_SIZE`），距列表底部
     200px 滚动、或焦点到达最后一个已渲染行时渲染下一批；`data-rendered-count` /
     `data-total-count` 与 listitem 的 `aria-setsize/posinset` 反映整集；
   - **busy / 结果数播报**（官方 `useBusyAnnouncement`）：每次 busy 开始播报
     "Loading" 一次，结果播报前撤回；每次搜索 settle 按搜索编号只播报一次结果数
     （空白态不播、低 `minQueryLength` 查询不播）；
   - **触摸拖拽收起搜索键盘**（官方 `useDismissSearchOnTouchDrag`）：结果列表单指
     竖直拖拽把焦点移出搜索框（交给 sheet panel），查询保留。
   仍未移植（相对官方 1129 行）：
   - `searchSource` 异步/同步混用的序列号与 cancel 仅做最小实现；
   - 模态内播报路由（Vue `useAnnounce` 一律写页面级 region，见 composables 偏差）。

   `SearchableItem.action` 对齐说明（非偏差）：类型字段保留，但固定官方 0.7.17 的
   bottom-sheet 行尚未 adopt 它；控件不渲染，条目仍按普通 checkbox 行显示，开发期按
   `tokenizer-sheet:item-action` 警告一次 “does not render yet”。Vue 版与官方一致。
2. **L2 列表 id 特例**：官方 `BaseTypeahead` 的 `useId()` 产出列表 id `_R_39dH1_`（关闭态是
   悬空 `aria-controls` 引用，L2 逐字符比较）；Vue 版按同值映射（与 Typeahead 已登记的特例
   一致）。运行时多实例会复用同一 id（仅关闭态悬空引用，不影响可访问性）。
3. **尾部队列宽度测量**接入共享 `observeResize`，由实际 `offsetWidth` 更新 CSS 留白。InputGroup 分支也接入共享 inline scroll viewport。
4. **焦点重定向**覆盖 inline 删除按钮的键盘进入与触摸移除时保留键盘收起状态。自定义弹出菜单的焦点交接仍待细化。
5. **禁用原因 tooltip**使用字段盒作为锚点，输入和 sheet trigger 通过 `aria-describedby` 关联。
6. **`statusVariant='tooltip'`**使用共享状态图标与 tooltip，描述引用随呈现切换。
7. **忙碌指示器**：官方用 `busyIndicatorLane` store，搜索期间显示 Spinner 并播报；Vue 版用
   `pendingSearches` 计数驱动 Spinner。idle 态 Spinner 按官方 DOM 逐属性镜像（因为 Vue 的
   `Spinner` 组件把 `role` 固定为 `progressbar`，官方允许 `role="img"` 覆写——跨组件缺口，
   见 `docs/parity/Spinner.md` 之外的登记）；busy 态复用 `Spinner` 组件（`role="progressbar"`）。
8. **`hasCreate` 的创建行**：与官方一样经 `__queryEntries` 派生 “Create X”，因此查询长度低于
   `minQueryLength`、搜索未返回或结果为空时仍可出现；创建行不参与搜索源的条数上限。Vue 版另保留
   一条即时提交适配：debounce 尚未产生创建行时，无高亮行的 Enter 也会直接创建 token
   （`type: 'create'`）并按选择语义清空查询；已有高亮行时仍由 BaseTypeahead 选中该行。
9. **`tokenOverflowBehavior='unfocusedLayer'`**：收起时为一个可聚焦的命名组，显示折叠 token。聚焦或点击后将输入与 token 移到覆盖原字段的 Layer，使用锚点宽度和逻辑起始边定位。焦点离开时收起，Escape 收起后焦点回到原位置。禁用时保留键盘停靠点和原因提示，禁止展开。表单隐藏字段始终留在原表单内。
10. **Token 锁定与 Clear all 文案**：PowerSearch 在主字段作用域提供可移除谓词和清除播报文案。普通 Tokenizer 继续使用组件默认行为。
11. **i18n**：固定官方 en fallback（“Remove {label}”“Clear all”“All items removed”
    “+N more”“Create "X"”等）；i18n runtime 未移植（仓库统一现状）。
12. **InputGroup 组合**：官方在 InputGroup 内去掉自己的 Field、按组尺寸、单行滚动轨道；Vue 版
    始终渲染自己的 Field 盒（与 MultiSelector/Typeahead 的既有裁剪一致），`inGroup*`
    styleKeys 仅为 L3 声明面保留。
13. **查询文本所有权**：与官方一样，Tokenizer 给 BaseTypeahead 的选中值恒为 `null`；输入文本
    由 BaseTypeahead 自己持有。Tokenizer 内的 `query` 只用于 inline → bottom-sheet 的查询交接，
    不参与受控选择值。消费方 `onKeyDown` 经 `TrailingKeyDownContext` 在内置导航/选择处理后执行，
    不能取消内置行为（对齐官方 FR10）。
14. **粘贴拆分 / `tokens` + `update:tokens` 是 Vue 扩展**：官方 Tokenizer 没有粘贴拆分，也没有
    `tokens` 别名（官方是 `value` + `onChange`）。Vue 版为满足受控/非受控与批量粘贴诉求：
    - `value`（官方）/ `tokens`（别名）提供即受控，`defaultValue` 为非受控初值；
    - 变更同时发 `update:value` / `update:tokens` / `change(items, change)`；
    - `hasCreate` 时，粘贴含 `, ; 换行 制表` 的文本会 `preventDefault` 并拆成多个新 token
      （无 `hasCreate` 或只有一段文本时保持原生粘贴）。L2 fixtures 不涉及交互，DOM 无差异。

## 未覆盖 / 后续

- bottom-sheet 已关联选中计数及逐项标签，支持自定义 token 移除回调。触觉和滚动细节仍待核对。
- 渐进长列表的「行焦点触发下一批」已实现；官方在列表滚动区做触摸拖拽收起的
  `useDismissSearchOnTouchDrag` 已接入列表（焦点交给 sheet panel）。
- `renderToken` 的焦点交接（`menuFocusReturn` / `pressedOpener` / Safari click 不聚焦按钮）。
- InputGroup 的边缘遮罩与 `revealFocusedItem` 键盘滚动。
- `hasClear` 未进 L2：官方 `InputClearButton` 内嵌 Button + Tooltip 惰性哨兵 + 悬空
  `aria-describedby`，Vue 无法无损对齐（同 Typeahead 的既有结论）；单测覆盖清除行为。
- `startIcon` / `endContent` / `renderItem` / `renderToken` 的内容型 props：函数/VNode 不可
  JSON 序列化，未进 L2；组件实现已支持（插槽优先）。
- token 列表节点在脚本里以 render 函数生成（`TokenList` / `TruncatedTokenList` 两个无包裹
  子组件），以确保 `OverflowList` 的默认插槽拿到 **VNode 数组**（模板里 `<template v-for>`
  会折叠成单个 Fragment，导致折叠计数错误）。
