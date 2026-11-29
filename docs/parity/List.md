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

## 重排作用域的 Vue 签名

`@syntrofic/core/internal/reorder` 的 `useListReorderScope` 通过计算引用返回
`{session, options}`。会话未启用时，引用值是 `null`，`ListReorderScope` 输出默认插槽。
会话提供 `commit`、`ownsCommit`、`Host`、`Handle`、`RowName` 以及可用 `v-bind`
应用的行与列表样式属性。现有扁平控制器仍可用于旧调用。Vue 用共享绑定集合为适配后的
重排对象保留发起方，公开构造函数接受字符串和数字的键。

回归测试使用原生 `div` 行、两个可重排把手和一个固定行，测试开启、键盘移动、退出及
关闭后保留默认插槽。拖拽实现见「重排与动画接线」。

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
- `overflowInline: 'clip'`：StyleX 编译期别名把它输出为 `overflow-x: clip`（astryx.css 无 `overflow-inline`），Vue 只写编译后的 `overflow-x`；parity:css 官方一侧按同一别名表比较（scripts/parity/normalize.mjs `STYLEX_PROPERTY_ALIASES`）。

## 未覆盖 / 遗留

- ListItem 的触摸命中带已接线（`useHitAreaWatch` + `astryx-list-item--hit-area::after`，
  见 `docs/parity/composables.md` §5）；`travelling` 的置顶已随 `useListLayoutMotion` 移植
  （交叉两行中较长 glide 上浮，见下节）。
- Swipe：`List` 的 `overflow-x: clip`（官方 `overflowInline: 'clip'`，「行滑出时裁剪」）已存在；`ListItem` 的
  `swipe` 经 `swipeWithItemKey(swipe, itemKey)` 交给 `Item`，面板与手势已接线（手势/动画曲线
  为最小等价，见 `docs/parity/Swipe.md`）。`travellingStyles.raisedSwipeRow`（触摸下抬起
  正在滑动的行）的 z-index 规则在 `Item/pressLayer.css`，随 travelling 标记生效。
- 官方 `Item` 的 `layout="inline"` / `labelLines` / `interactiveRef` 完整委托语义（Vue 用 `interactiveEl`）
  未在 ListItem 对外暴露（ListItem 的 props 面不变）。
- 依赖 Item 的其它消费方（CheckboxList / RadioList / DropdownMenu / Selector）尚未改为复用 Item；
  它们的内联行布局视觉在整包加载时改由 `Item.vue` 的 `.astryx-item` 声明提供（原 `List/item.css`
  的子路径导入场景本就不可达），后续按 Item README「复用清单」逐个迁移。

## 重排与动画接线

- `createReorderable` 以实际 DOM 顺序为准，支持固定行边界、键盘或 hint 按钮移动、鼠标拖拽和触摸停留，应用处理提交回调。通过共享播报通道报告选取、落点、取消和模式退出。
- 布局更新（本轮，`useListLayoutMotion` = 官方 `listLayoutUpdates.ts` 611 行的逐函数移植）：
  - `onBeforeUpdate` 测量（等价官方 `LayoutChangeSnapshot`/getSnapshotBeforeUpdate）：±1 视口内带键行的
    位置（扣除行自己的纵向位移）、行位移（`readTranslation`）、行进顺序；报告视野内每行 + 最后一行。
  - 退场用官方僵尸行方案：被移除的行按原序放回（`data-astryx-leaving` + inert + aria-hidden + 负
    margin 让出空间），`holdLayoutExit` 播退场，播完移除；视野外/未被报告的行随提交立即而去。
  - `keepPresentation` 已移植：ListItem `onBeforeUnmount`（行仍在文档、子组件清理之前）为被报告的行
    `commitStyles` 记录行与部件的动画呈现并恢复原件；放回时 `showAsItLeft` 写回记录——退场画面即
    离开时的画面（如 swipe 的行进位移）。
  - swipe 位移结算（`settleTranslation`）：退场前位移挪到子元素，行在自己的盒子里、视野内退出。
  - 进入（`playLayoutChange`）、FLIP 共享批次、交叉行较长 glide 上浮（`travelling`）、重排会话自己的
    提交不测量（`ownsCommit`）均与官方一致。
  - 有界偏差两条：① 官方 `landLayoutGlideSideways` 以 WAAPI `setKeyframes` 把 swipe 退场行 glide 的
    横向分量单独拆出保留纵向滑动；本移植 motion 内核无单轴拆分接口，用 `landLayoutGlide` 整段落位——
    仅同一次提交移除多行且下方被移除行带 swipe 位移时可观察（单行移除时纵向移动为零，完全一致）。
    ② 官方批次「下一帧无人认领即丢弃」自清路径在 motion 内核中尚未移植；同序提交改为照常 flush
    批次——仅同序提交本身改变行布局时可观察（官方不动画，本移植滑到位）。
- MarkerScope、EdgeScope 和静态标记使用 Layer 上下文边界。任务标记使用只读 CheckboxInput。
- 拖拽副本采用静态惯性克隆与视口坐标。官方以列表内副本和计数器交接保留有序编号，Vue 的拖拽副本目前独立于原列表计数器。
- 本轮验收：`vitest run packages/core/src/components/List` 2 files / 51 tests ✅（List 33：SSR、
  插槽、重排作用域、travelling 标记 + 布局更新 17 例——僵尸放回/让位/退场移除/FLIP/视野外即去/
  同序不制造僵尸/keepPresentation 记录恢复/no-op/容错/未报告不记录/在飞 glide 承接连续性/
  settleTranslation/readTranslation/进入渐显/多行移除顺序/批次不污染/swipe 结算集成；ListItem 18）；
  `vue-tsc -p packages/core` 0 error ✅。
