# List / ListItem 一致性报告

- 官方来源：`src/List/List.tsx`（514 行）、`ListItem.tsx`（683 行）、`ListContext.tsx`、`ListReorderHandle.tsx`、
  `listReorderEngine.tsx`、`src/Item/Item.tsx`（1156 行，已移植）+ `List.doc.mjs` / `ListItem.doc.mjs`
- Vue 实现：`packages/core/src/components/List/`
- 结论：DOM ✅ / 样式 ✅（6 ⚠️ 见下）/ 行为 ✅（List/ListItem 主分支）；重排与动画子系统见下方本批记录

## 技术债清理：ListItem 改为组合 Item（本轮）

官方 ListItem 是 `Item` 的直接组合消费者（`<Item as="li">` + 4 个 Item 接缝上下文）。本轮把 Vue 版
内联复刻的行布局替换为该官方结构，对外 props / slots / DOM 不变：

| 项 | 改造前 | 改造后 |
| --- | --- | --- |
| ListItem 根 | 自建 `<li>` + 内联 `renderCenter/renderInner`（隐形 button/anchor、点击/指针委托、aria、根属性全部手写） | `<Item as="li">`：行布局 / 交互 / ARIA / 根 `data-*` 由 Item 计算 |
| Item 布局样式 | `List/item.css`（232 行 Item.tsx 布局子集：根 flex、density、start/label/description/end、overlay、焦点环） | 删除；由 `Item.vue` 的 `<style>` 提供（唯一一份 `.astryx-item*` 声明） |
| Item 接缝 | 无（构造 marker 后直接拼进自建结构） | `provideItemListRow(true)` / `provideItemMarkerColumns(marker)` / `provideItemTrailing(null)` / `provideItemLabelNeeded(false)`（官方 L660-L677 的渲染树形状） |
| marker 渲染 | ListItem 自建 VNode 后自行排布 | ListItem 仍构造 marker VNode；交给 Item 渲染，并以身份匹配 `ItemMarkerColumnsContext` 得到 `marker + content` 两格（`astryx-item__marker-content`） |
| `href` 行表面点击 | ListItem 自己的 `handleRootClick` | Item 的 `ItemListRowContext` 链接行逻辑（命中带 / 粗指针代理到行 anchor） |
| 交互行根属性 | 手写 `data-astryx-pressable` 等 | Item 计算（`data-astryx-pressable` / delegate 的 `data-pressable-container`） |

删除的重复代码量：`item.css` −232 行；`ListItem.vue` 脚本+模板 438 → 233 行（−205 行），
文件总计 954 → 518 行（−436 行重复实现）；`index.ts` 去掉 `import './item.css'`（−3 行）。
ListItem 的 `<style>`（284 行）保持为官方 `ListItem.tsx` 的 `stylex.create` 声明集合（marker / 编号列 /
分隔线 / 边缘 / 重排 handle），未移入 Item。

## parity 数字（改造前 → 改造后）

| 命令 | 改造前 | 改造后 |
| --- | --- | --- |
| `parity:dom List ListItem` | fixtures ✅ 40 / ❌ 0 · 组件 2/2 | fixtures ✅ 40 / ❌ 0 · 组件 2/2 |
| `parity:css List` | keys 38 · ✅ 32 · ⚠️ 6 · ❌ 0 · 多余属性 0 | keys 38 · ✅ 32 · ⚠️ 6 · ❌ 0 · 多余属性 0 |
| `vitest run List` | 2 files / 23 tests ✅ | 2 files / 29 tests ✅（新增 marker 接缝重渲染 / listStyle 切换 / 插槽映射 / xstyle / ref 用例） |
| `audit-contract` | List ✅ | List ✅ |
| `vue-tsc`（List 范围） | 0 error | 0 error（包内其它组件的既有错误不计） |

parity:dom 40 条 fixture 的归一化 DOM（tag / 稳定 class / data-* / aria / id 关系）逐节点一致，
证明「组合 Item」与改造前的手写结构在官方 parity 口径下等价。

## 2026-11-26 签名核对修正

- `List` 的 `header` prop 由 `string` 放宽为 `ListContent`（`string | number | VNode | VNode[] | null`，
  官方 `header: ReactNode` 的 Vue 映射），prop 经内容渲染组件输出（`#header` 插槽仍优先）。
- 根元素属性顺序对齐官方 `{...props}` 最先展开：调用方 attrs 先写入，`data-testid` /
  `aria-labelledby` / `start` / `role` / `data-container-corner` / theme `data-*` / class / style
  等契约属性一律覆盖调用方（此前调用方可覆盖 `role`、`aria-labelledby` 等，与官方相反）。
- `ListReorderScope`：官方 `useListReorderScope` 无会话时返回 `null`、组件只渲染 children；
  Vue 会话对象始终存在，改由 `reorder.enabled`（无 reorderable/options 时为 `false`）作等价判据，
  无会话时不再 provide `ListContext`、不渲染 hint。

## 2026-11-27 签名审计证据（useListReorderScope / ListReorderScope 仍 unresolved）

审计对照：`dist/List/ListReorderScope.d.ts` vs `packages/core/src/components/List/ListReorderScope.ts`。
结论：**解析器限制 + 真实架构差异并存**，本轮保留为 unresolved 并记录证据，不削类型迁就解析器。

1. **解析器层面**：本地返回类型标注为 `ListReorderContextValue`，其定义为
   `ListReorder = ReturnType<typeof useListReorder>`——`ReturnType<typeof …>` 工具类型链
   审计解析器无法展开，形状抽取失败 → unresolved。即使改写为显式接口也无法进入
   matched/vueAdaptations，因为存在下面的结构性差异，故不做只为解析器的类型 churn。
2. **真实架构差异**：官方 `useListReorderScope(reorderable)` 返回
   `{session: {commit, ownsCommit, Host, Handle, RowName, rowStyle, listStyle}, options} | null`
   （见官方 `List/listReorderContext.ts`：会话即引擎，`Host`/`Handle`/`RowName` 是渲染时
   组件，`rowStyle`/`listStyle` 是拖动位移样式）；本地会话是扁平对象
   `{instructionsId, instructions, enabled, activeKey, activeHandle, hints, register, positionOf,
   canReorder, toggle, move, finish, onKey, onFocusOut, pointerDown, isDragging}`，
   无可空分支、无会话组件/样式成员。这是重排引擎简化移植的既定架构适配（引擎差异见下文
   「重排与动画接线」），不是可以在类型层对齐的偏差；消费方（lab ListInput 等）按
   `reorder.enabled` 判据接线。
3. 严格模式修复（本轮）：`reorderModel.ts` / `useListReorder.ts` 的 26 个
   `noUncheckedIndexedAccess` 报错全部以非空断言消除（索引上界均由同一循环/常量表保证，
   断言在编译后零开销、行为逐字节一致），vue-tsc 本目录 0 错。

## 覆盖

fixtures List 22 条、ListItem 18 条；density(3) × dividers(2) × edge(4) × edgeCompensation × header ×
listStyle(4) × start；ListItem label/description/start/end/align(3)/selected/disabled/href(+target/rel/disabled)/
itemKey/class/id。新增单测：ListItem 重渲染后编号共享列仍为两格（marker 身份接缝）、`listStyle` 切换（decimal → disc）
后接缝随之切换、SSR 命名插槽映射、xstyle/style 合并、`el` ref 转发、delegation 的 `data-pressable-container`。

## 已登记偏差（parity:css 的 6 ⚠️，均为归一化不可比，非实现差异）

- `content` 值 ⚠️：CSS `content: counter(...) "."` 与 `content: ""` 在 parity:css 归一化后与官方 spec
  （去引号形式）文本不同；涉及 `decimal` / `lowerAlpha` / `lowerRoman` / `handle` / `listStyles.list`。
- `counterStart` ⚠️：官方 StyleX 动态 `counter-reset: astryx-list {{value}}` → Vue「类 + 内联
  `--astryx-list-counter`」变量（ADR-4 已批准模式）。
- `overflow-inline`：spec 抽取为逻辑属性，实际行为由 `overflow-x: clip` 承担（两者都写）。

## 未覆盖 / 遗留

- ListItem 的触摸命中带已接线（`useHitAreaWatch` + `astryx-list-item--hit-area::after`，
  见 `docs/parity/composables.md` §5）；`travelling` 的置顶仍未完整移植。
- Swipe：`List` 的 `overflow-inline: clip`（官方「行滑出时裁剪」）已存在；`ListItem` 的
  `swipe` 经 `swipeWithItemKey(swipe, itemKey)` 交给 `Item`，面板与手势已接线（手势/动画曲线
  为最小等价，见 `docs/parity/Swipe.md`）。`travellingStyles.raisedSwipeRow`（触摸下抬起
  正在滑动的行）依赖布局动画子系统，未移植。
- 官方 `Item` 的 `layout="inline"` / `labelLines` / `interactiveRef` 完整委托语义（Vue 用 `interactiveEl`）
  未在 ListItem 对外暴露（ListItem 的 props 面不变）。
- 依赖 Item 的其它消费方（CheckboxList / RadioList / DropdownMenu / Selector）尚未改为复用 Item；
  它们的内联行布局视觉在整包加载时改由 `Item.vue` 的 `.astryx-item` 声明提供（原 `List/item.css`
  的子路径导入场景本就不可达），后续按 Item README「复用清单」逐个迁移。

## 重排与动画接线

- `createReorderable` 以实际 DOM 顺序为准，支持固定行边界、键盘或 hint 按钮移动、鼠标拖拽和触摸停留，应用处理提交回调。通过共享播报通道报告选取、落点、取消和模式退出。
- Vue 在更新前后测量带键行。卸载前捕获当次列表更新已登记的滑动行及面板动画帧，以保留退场画面。共享动画句柄负责外部内容的滑动，行内补进出场及位置变化。复杂手势中断的逐帧重定位和拖放释放的合成器曲线仍有差异。
- MarkerScope、EdgeScope 和静态标记使用 Layer 上下文边界。任务标记使用只读 CheckboxInput。
- 拖拽副本采用静态惯性克隆与视口坐标。官方以列表内副本和计数器交接保留有序编号，Vue 的拖拽副本目前独立于原列表计数器。
- 本批未运行验收，待全仓改动完成后由 Lead 统一执行。
