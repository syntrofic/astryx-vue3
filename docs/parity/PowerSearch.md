# PowerSearch 一致性报告

## Astryx 0.7.23 复核

- 只输入值时，启用 `isValueOnlyMatchAllowed` 的操作符可以返回完整筛选项。枚举按完整匹配、前缀、词首排序。每个字段先展示三条，再通过 More 把 `openingQuery` 传给编辑器。多个操作符可共享一个异步来源，切换查询会取消旧请求。
- 弹层与底部面板共用枚举、搜索项和相对日期的值转换。自定义编辑器可调用 `onSave`，Enter 保存时只提交一次。相对日期和日期范围沿用组件语言与时区。
- `usePowerSearchConfig` 保留 Vue 的 `.value` 读取方式，同时直接暴露 `config` 和 `applyFilters`。新增用例见 `PowerSearch.valueOnly.test.ts`。
- 本次样式核对覆盖 51 个键，仍有 6 个既有声明占位。下方原始报告列出嵌套编辑器及状态图标等剩余限制。

## 历史移植记录

- 官方来源：`packages/core/src/PowerSearch/`（`PowerSearch.tsx` 1749 行 +
  `PowerSearchBottomSheet.tsx` 2572 行 + `PowerSearchEditPopover.tsx` 1030 行 +
  `PowerSearchValueEditor.tsx` 1200 行 + `usePowerSearchConfig.ts` 636 行 +
  `usePowerSearchSource.ts` 300 行 + 其余辅助文件；目录合计 **9901 行**），
  `PowerSearch.doc.mjs`（588 行）。
- Vue 实现：`packages/core/src/components/PowerSearch/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（主路径 + bottom-sheet 呈现：三张可堆叠 sheet /
；未接线细节见下方 GAP 清单）**
- 覆盖：fixtures **19 条**（PowerSearch 14 + PowerSearchToken 5）；
  variants：size sm/md/lg、label 显示/隐藏、placeholder、filters（交互 token +
  EndLane）、read-only、disabled、resultCount（number/string）、endContent、
  `data-testid`、token 值类型 enum/empty/string/number+units/disabled。
- 验收证据（本机）：
  - `node scripts/parity/parity-dom.mjs PowerSearch PowerSearchToken` →
    `fixtures ✅ 19 / ❌ 0 · 组件 2/2 通过`（bottom-sheet 呈现接入后无回退）
  - `node scripts/parity/parity-css.mjs PowerSearch` →
    `keys 51 · ✅ 45 · ⚠️ 6（声明面占位）· ❌ 0 · 多余属性 0 · @layer astryx-base ✅`
    （6 个 ⚠️ 均为 nested editor / status icon / sheet 触控热区等尚无消费者的声明面占位，
    非本次引入；见 README §4.3）
  - `node_modules/.bin/vitest run packages/core/src/components/PowerSearch` →
    **70 passed**（24 主路径 + 7 呈现契约：SSR trigger / adaptive 分辨率 /
    open-close / 草稿 Done 回放 / Escape 不提交 / handoff + 7 sheet 行为契约：
    三 sheet 堆叠（Filters 上打开 Add filter / Escape 只关顶层）、字段分组标题、
    content-search（bootstrap / 键入过滤 / 选择进 value 步 / Cancel 返回）/
    1000 行浏览上限 / Clear all 二次确认 / 脏 draft 关闭二次确认
    + 9 `components[type].Editor` 覆盖契约：替换正文与页脚 / 操作符组仍渲染 /
    create 保存追加 / create null 放弃 / edit 进入 / edit null 删除 / edit 原位
    更新 / onCancel 不写改动 / 无覆盖类型走内建
    + 7 焦点恢复契约：删中间行偏后 / 删末尾行前一行 / 删唯一行回 Add filter /
    跨过只读行 / 连续删除不重新瞄准 / Clear all 确认回 Add filter / 受控 config
    更新移除聚焦行后焦点留 sheet 内
    + 11 `nearestEditableIndex` / `isSupportedOperator` 纯函数单测
    + 4 value 步 footer/结构契约：create Apply 文案 "Add filter" 且空值禁用 /
    edit 文案 "Apply" / readOnly solo Cancel（width 100% + sole-action +
    touch-hit-area，无 Apply）/ 整片滚动结构 + Operator 组 RadioList 化 +
    同值类型操作符切换保留草稿值）

## 已移植（主路径）

| 子系统 | 官方文件 | 状态 |
| --- | --- | --- |
| 主组件（popover 呈现） | `PowerSearch.tsx` | 复用 Tokenizer、字段建议和 token 自定义渲染。结果数、清除和状态提示经 Tokenizer 尾部区域。 |
| 类型面 | `types.ts`（443 行） | ✅ 全量（ReactNode → VNode/Component；handleRef → defineExpose） |
| 字段建议 source | `usePowerSearchSource.ts`（300 行） | ✅ 逐条（field / field+operator / field+value / content search / maxSearchResults / 1000 上限 / 分组顺序） |
| 内部 config | `useInternalConfig.ts`（80 行） | ✅ |
| 编辑弹层 | `PowerSearchEditPopover.tsx`（1030 行） | ⚠️ 主路径 ✅（field/operator Selector + ValueEditor + Apply/Cancel/Delete + Enter/Escape + empty 立即保存 + edit dialog 命名）；nested 树编辑器复用 TreeList |
| 值编辑器 | `PowerSearchValueEditor.tsx`（1200 行） | 所有值类型接入相应控件。列表、日期与数字编辑器区分弹层提交和 BottomSheet 草稿 |
| 公开 token | `PowerSearchToken.tsx`（111 行） | ✅（L2 5 fixtures ✅） |
| 公开编辑器 | `PowerSearchFilterEditor.tsx`（67 行） | ✅ 结构（L2 未收录：编辑器需交互 props，见下） |
| config 工具 | `usePowerSearchConfig.ts`（636 行） | ✅ `createPowerSearchConfig` / `usePowerSearchConfig`（Vue `computed`）/ `applyFilters` 全量 |
| 值格式化 | `formatFilterValue.ts` / `formatTokenValue.ts` / `powerSearchDateZone.ts` | ✅ 逐条（Intl 数字/日期；token label/value 组合；truncateCharacters）；文案经 `PowerSearchFormatStrings`、数字/日期经调用方 `locale` 传入（官方为 `t` + `locale`） |
| 操作符标签 | `resolveOperatorLabel.ts` | ✅ 接收共享 i18n 的 `TranslatorFn`（自定义 operator 的任意 key 由官方同款整份英文回退兜底） |
| i18n 文案 | `i18n/generated-english/PowerSearch/*`（7 份）+ `Tokenizer/Tokenizer.generated` | ✅ 共享 i18n 层（2026-11-25）：`PowerSearch.strings.ts` 的 `usePowerSearchStrings()` 按消费模块分组（`search` / `sheet` / `editor` / `valueEditor` / `format`），随 `InternationalizationProvider` 的 locale/overrides 生效；旧 `PowerSearch.i18n.ts` shim 已删除 |
| bottom-sheet 呈现 | `PowerSearchBottomSheet.tsx`（2572 行） | ✅ trigger 字段 + **三张可堆叠的独立 BottomSheet**（Filters / Add filter / value）+ content-search + 分组字段 + 1000 行上限 + Clear all/discard 二次确认 + 草稿 Done 回放（见下节） |
| 呈现解析 | `hooks/useAdaptivePresentation.ts` | ✅ `packages/core/src/composables/useAdaptivePresentation.ts`（+6 单测） |
| 样式 | 全部 style key | ✅ 45 ✅ + 6 ⚠️ 占位（含 bottom-sheet 声明；无 ❌） |

## bottom-sheet 呈现（三张可堆叠 sheet）

`useAdaptivePresentation` 的判定（紧凑 = 宽 < 主题 `md`（默认 768）或高 < 500，
且主指针 coarse）：

| `presentation` | 服务端 / 水合首帧 | 客户端（细指针或大屏） | 客户端（紧凑 + 粗指针） |
| --- | --- | --- | --- |
| `'popover'`（显式） | popover | popover | popover |
| `'bottom-sheet'`（显式） | bottom-sheet | bottom-sheet | bottom-sheet |
| `'adaptive'`（默认） | popover | popover | bottom-sheet |

- 切换是响应式的：媒体查询变化（设备旋转 / 平板接鼠标）会重新解析；打开中的
  flow 用 latch（`isSheetOpen || isSheetPresented`）保持呈现不变，关闭后再切换。
- `popover → bottom-sheet`（或反向）时把焦点交给新呈现面的主控件：combobox
  input ↔ trigger；本次切换自己移动的焦点不重复发 `focus`/`blur`（对齐官方
  `handOffFocusRef`）。焦点不在字段内时不做 handoff。
- 打开中的 popover 编辑态在切到 sheet 的同帧重置，避免 stale editor 再次打开。
- 该判定读取**默认紧凑定义**：本仓库 theme 的 `__adaptations` 尚未移植
  （恒为 undefined），主题移动 `md` 时行为不会跟随（官方读
  `useCompactDefinition()`）；已登记为偏差 8。

### 结构（对齐官方）

- **三张 sibling `BottomSheet` 堆叠**：Filters（manage）→ Add filter（fields）→
  value。打开条件与官方一致：
  - `isManageSheetOpen = step==='manage' || (step==='fields' && !directEntry) ||
    (step==='value' && (draft.mode==='edit' || !directEntry))`；
  - `isFieldsSheetOpen = step==='fields' || (step==='value' && draft.mode==='create')`；
  - value sheet 打开于 `step==='value'`。
  关闭顶层露出下层，所以**没有 Back 按钮**；关闭 value = Cancel 回来源步、关闭
  fields = 回 Filters（直接进入的 Add filter 关闭即结束 flow）、关闭 Filters =
  结束 flow（脏 draft 先确认）。堆叠由
  `components/BottomSheet/bottomSheetStack.ts` 负责（让位 / 单一 scrim / 顶层顺序）。
- **Add filter**：字段按 group 分组（ungrouped 在前，标题 General，官方
  `groupItems(ungroupedFirst: true)`）；`contentSearchFieldKey` 存在且默认操作符是
  `string` 时改用 content-search：搜索框（`role="searchbox"` + `aria-controls`）+
  同步建议行（来自字段 typeahead 源），Enter 选第一条，带值的建议直接加 filter、
  其它进 value 步。
- **浏览上限**：空查询字段/建议最多 1000 行（官方 `MAX_BROWSE_MENU_ITEMS`），非空
  查询按 `maxSearchResults` 截断。
- **value 步**（2026-11-27 对齐官方结构）：整片滚动（sheet 不带 fixed-footer/
  scroll viewport，sticky header 升到顶、footer sticky 在底，`Heading maxLines=1`）；
  复用 popover 的 `PowerSearchValueEditor`（presentation='bottom-sheet'）——选项型
  （enum/enum_list/date_relative）为 RadioList/CheckboxList 行且无 editorInput 包裹，
  输入型包 `editorInput`；多可见操作符时 Operator 组用 RadioList（行 label 为
  fieldOperator 全文），组与编辑器各自包 controlSection，lone editor 直接坐在
  sheet 表面（布局经内部 `PowerSearchSheetValueLayout.vue` 产出同款 DOM）；
  操作符切换按官方数学保留同值类型的草稿值；empty 操作符的草稿值在创建/切换时
  即就位 `{type:'empty'}`。footer：`isReadOnly` 时仅 solo Cancel（`width="100%"` +
  footerSoleAction + touchHitArea），否则 Cancel/Apply 双按钮（均 `size="lg"` +
  footerEqualAction，Apply 仅 `isDraftRenderable` 时渲染并按 `isSaveDisabled` =
  editorDisabled || 无 operator || 无 value 禁用）；主按钮文案
  `saveButtonLabel ?? (edit ? editor.apply : sheet.addFilter)`——宿主因此必须收到
  未解析的 `popoverSaveButtonLabel` 原 prop。受控 config 更新移除正在编辑的
  field/operator 时正文换 unavailable 说明、焦点按官方 `cancelButtonRef` 逻辑
  移到 Cancel；nested 编辑器的 operatorOptions 只含当前操作符一项（picker 隐藏）。
  one-tap（empty 操作符）行点击即删除。manage 步 solo Done 补 `width="100%"` +
  touchHitArea。
- **二次确认**：Clear all 与脏 draft 的关闭走共享 `SheetConfirmation`
  （`components/BottomSheet/SheetConfirmation.vue`，官方 internal 组件）；
  确认清空只改 draft，Done 才上报。
- **结果数播报**：sheet 打开期间 EndLane 的 `resultCountText` 变化在 sheet 内用
  `useAnnounce` 播报（官方「owner 的 effect 在 sheet 打开时保持安静」时序）。
- 行删除 / Clear all 只改 draft，Done 之前不向外上报；Done 把编辑日志按顺序重放
  （`replayDraftEdits`），受控父组件期间新增/删除的 filter 不会被覆盖。
- **`components[type].Editor` 覆盖**（2026-11-27 补齐，官方 `EditorOverride`）：
  覆盖组件替换 value 步正文与 Apply/Cancel 页脚，操作符组（字段 label +
  操作符 Selector）两条路径都渲染；props 按官方形状下发（`config` 为调用方
  config、`filter` 为 PartialFilter 快照、`mode`、`onSave`、`onCancel`、
  `saveButtonLabel`、`isReadOnly`、`timezoneID`）；`onSave(null)` 在 edit 模式
  删除被编辑行、create 模式放弃创建；key 随草稿 generation/field/operator
  重挂载（官方：编辑器挂载时读取 filter）。
- **nearest-editable-row 焦点恢复**（2026-11-27 补齐）：行删除 / 受控更新
  移除焦点行后，焦点按官方 `nearestEditableIndex` 数学落在剩余行中最近的
  可编辑行的 remove 按钮上（距离在被删后的新数组下标空间度量，平局偏好被删
  位置之后），没有可编辑行时回退 Add filter；Clear all 确认后焦点落 Add
  filter（官方 `closeClearConfirmation`：Clear all 按钮随之卸载）。行为测试
  见 `PowerSearch.sheetFocus.test.ts`、纯函数单测见
  `powerSearchSheetUtils.test.ts`。

### 仍缺

- 模态内播报路由（Vue `useAnnounce` 写页面级 region）；
- 官方 replace handoff（BottomSheet 栈的 replace 语义，属 BottomSheet 底座，
  见 docs/parity/BottomSheet.md）。

## 已登记偏差（含原因与影响）

1. **主字段**：Popover 使用 Tokenizer 的 combobox、清除按钮、加载状态和尾部预留。PowerSearch 保留受控的筛选集、词条编辑器与删除索引。清除所有保留只读筛选条件，空查询的 Backspace 遵循 Tokenizer 对最后一项的只读限制。
2. **交互 token**（2026-11-27 回到官方组合方式）：`PowerSearchTokenChip.vue` 删除内联副本，
   改为官方 `renderFilterToken` 同款组合——`TokenNamingContext` provide
   `{actionName: fullText, removeName: fullText}` + 共享 `Token.vue`（`Token.vue` 经
   `inject(TokenNamingContext)` 以内层 button 的 `aria-label=actionName`、remove 按钮
   catalog key 的 label 参数取 `removeName` 消费；context 与官方一致不公开导出）+
   endContent 槽位的加粗 value 文本。BottomSheet 触发器使用相同的 token 渲染与
   自定义组件，交互由整个触发器承接。
3. **禁用原因和状态**：Popover 走 Tokenizer，BottomSheet 触发器连到状态提示和禁用原因的浮层 ID。
4. **`tokenOverflowBehavior`** 由 Popover 主字段透传给 Tokenizer。`unfocusedLayer` 展开覆盖字段的独立浮层，BottomSheet 触发器按官方布局忽略该属性。
5. **闭合菜单引用**：combobox 的 `aria-controls` 现在使用 Tokenizer 分配的菜单 ID。原 PowerSearch 的 SSR 字面值及运行时样式记录是历史记录，本轮未重跑验收。
6. **`data-testid` 命名**：Vue 编译器把 `data-testid` attr 解析为驼峰
   `dataTestid`；组件读取两者并落到 combobox input（官方落到 primary control
   同语义）。
7. **清除操作**：按钮由 Tokenizer 渲染。操作后使用 PowerSearch 的清除播报，区分所有筛选条件和可编辑筛选条件。
8. **`useAdaptivePresentation` 使用默认紧凑定义**：官方从当前主题的
   `useCompactDefinition()` 读 `md` 断点；Vue 版因 theme `__adaptations` 未移植，
   固定使用官方默认值（768 / 500）的 query。影响：主题自定义 `md` 时 sheet
   阈值不跟随；主题 adaptations 落地后改为读取主题定义。
9. **presentation 切换的焦点交接为最小实现**：官方通过 callback ref 的
   detach/attach 精确判定「焦点曾在本字段」；Vue 版在表示面翻转的 pre/post
   watcher 中读 `document.activeElement` 与 root 包含关系。影响：极端时序（切换
   与外部 focus 同 tick）可能不做交接；主路径与官方一致（测试覆盖旋转 handoff）。

10. **Vue 增补的纯函数导出签名**（i18n 接线连带）：`formatFilterValue` /
    `formatTokenValueText` 第 4 参为 `PowerSearchFormatStrings`、第 5 参为 `locale`
    （官方形如 `t` + `locale`）；`formatTokenLabel` / `formatTokenText` /
    `tokenTextKeepsParts` 首参为 `PowerSearchFormatStrings`；`resolveOperatorLabel`
    的 translator 可省略（shipped 英文兜底，官方同款整份英文注册）。
    影响：根 barrel 导出的这些 Vue 增补函数调用方需传 strings/locale；本仓库内
    调用点（组件 + 单测）已全部更新。

## 未覆盖 / 后续（GAP 依赖见 docs/09）

1. **bottom-sheet 呈现：主交互已补齐，剩余为跨子系统依赖**
   已实现：三张可堆叠的独立 BottomSheet（Filters / Add filter / value，无 Back
   按钮；堆叠/让位/单一 scrim 由 `BottomSheet/bottomSheetStack.ts` 提供）、
   content-search（搜索框 + 同步建议行 + Enter 选第一条）、字段分组标题、1000 行
   浏览上限、Clear all / discard 二次确认、结果数在 sheet 内播报、触摸拖拽收起
   搜索键盘、value 步复用 popover 编辑器、草稿 Done 回放、呈现切换 handoff。
   仍未移植：
   - 模态内播报路由（Vue `useAnnounce` 写页面级 region）；
   - 官方 replace handoff（BottomSheet 栈的 replace 语义，见
     docs/parity/BottomSheet.md）。
   已于 2026-11-27 补齐：sheet 内 `components[type].Editor` 覆盖、受控更新 /
   行删除后的 nearest-editable-row 焦点恢复（`nearestEditableIndex` 官方数学
   + 行为测试）。`components.Token` 覆盖此前已在 popover 与 sheet 触发器两侧
   生效（`PowerSearchTokenChip` 的 override 分支）。
   完成度估算：按官方目录 9901 行计，bottom-sheet 约占 ~26%，当前整体约 **90%**。
2. **status icon / `statusVariant='tooltip'`**：官方 `useInputStatusIcon` 在
   EndLane 渲染状态图标（tooltip 变体为 InfoTip button）；Vue 版只通过 `Field`
   渲染状态消息与 input 的 `aria-invalid`/`aria-describedby`，EndLane 状态图标未渲染。
   影响：状态消息可见、可读；缺少图标入口。
2.1 **软键盘（TEMP-PENDING，W10-A04）**
   `useMobileKeyboard` / `keyboardLayoutGuide`，见 `docs/parity/composables.md` §4）。
   PowerSearch 的 bottom-sheet 呈现复用 `BottomSheet`，因此 tall 面板会自动获得
   `--astryx-bottom-sheet-keyboard-inset` 与聚焦 reveal（`BottomSheetPanel` 已接线）；
   但 PowerSearch 的书单/值编辑器聚焦、popover 呈现的触摸 reveal、以及官方 sheet
   的 ride 动画仍未接线。影响：触摸端 sheet 内输入在 tall 面板下可滚动到键盘上方；
   popover 呈现与 ride 动画仍与官方不同。
5. **nested 过滤器编辑器**：popover 与 sheet 共用 TreeList 树编辑器，递归添加、移除和编辑子过滤器，仅当所有子过滤器都完整时更新可保存值。
6. **列表值编辑器**：`string_list` 和 `entity_list` 复用 Tokenizer。字符串支持按操作符选项创建 token；实体保留搜索结果的自定义行和照片。关闭词表在弹层用 Tokenizer，BottomSheet 的枚举和相对日期用复选或单选行。
7. **日期与数字值编辑器**：绝对日期用 DateInput，有时刻的值由 DateInput 与 TimeInput 合并。日期范围在弹层用 DateRangeInput，在 BottomSheet 内用 Calendar；读写保持 `resolveDateZone` 语义。数字草稿按 NumberInput 的地区格式及约束解析，BottomSheet 输入期间更新 Apply 可用性。BottomSheet 在 Apply 时确认草稿。
8. **历法**：主字段、独立 PowerSearchToken 和 BottomSheet 的日期描述都使用国际化 Provider 的历法。UTC 时间戳和日期编辑器的时区转换保持原有语义。
9. **announce 通道**：官方 `useAnnounce` 区分「所在 Dialog/Drawer 的 region」与
   共享 channel；Vue 版用仓库内 `useAnnounce` 的等价实现（结果数变化播报未逐条
   复刻「sheet 退出后再播报」的时序）。
10. **`components.Token` / `components.Editor` 覆盖**：Vue 版按官方 props 形状
    渲染 Vue `Component`；L2 不覆盖（交互 props 无法 fixtures 序列化）。
    `PowerSearchFilterEditor` 因此没有 L2 fixtures（其余 SSR 结构由单测/文档覆盖）。

---

## 历史 L5 视觉回归（Wave 10 收口，2026-11-24/25）

验收：`node scripts/parity/parity-visual.mjs PowerSearch` → **fixtures ✅ 14 / ❌ 0 · 组件 1/1 通过 · 最大差异率 0.000%**
（收口前：❌ 10，含 9 条尺寸不符，最大 1.40%）。`parity:dom PowerSearch` 14/14 ✅、
`parity:css PowerSearch` keys 51 · ✅ 45 · ⚠️ 6 · ❌ 0（⚠️ 均为既有已解释占位项）。

| # | 现象（修复前） | 根因 | 修法 |
| --- | --- | --- | --- |
| 1 | `default`/`label-shown`/`size-lg`/`disabled-empty`/`result-count*`/`data-testid` 高度少 2–6px（800×32 vs 800×30 等） | 官方字段盒 = `Tokenizer` wrapper（`inputWrapperStyles.base`）+ `sizeStyles`（`min-height: --size-element-*`）；Vue 用 Field 的 `.astryx-field-input__box--size-*`（`height: max(...)`）被本地 `power-search-runtime.css` 的 `.astryx-power-search__field { height: auto }` 覆盖后，**丢失 size 的 min-height 档**（内容 20+padding 8+border 2=30） | `power-search-runtime.css` 给字段盒补 `[data-size='sm'|'md'|'lg'] { min-height: var(--size-element-*) }`（官方 sizeStyles 语义；height:auto 保持 token 行可增长） |
| 2 | `size-sm` 同尺寸但 1.40%（placeholder 右移 5px） | 官方 `inputXStyle` **仅在有 token 时**传 `styles.inputCompact`（position:relative / padding-inline-start 5px / flex 1 1 40px）；空输入用 BaseTypeahead 自带样式。Vue runtime css 无条件下发 inputCompact | 把 inputCompact 规则收敛到 `.astryx-power-search__field--with-tokens input`，并补齐官方 `:placeholder-shown` / `:placeholder-shown:focus` 变体（min-width/flex/margin-inline） |
| 3 | `result-count*` 同尺寸但 1.15–1.89%（输入框 782px vs 723.7px，结果数 lane 位置/宽度/transform 不同） | 官方内联呈现的 end lane 是 Tokenizer 的 `styles.endSection`：**绝对定位**（`inset-inline-end: spacing-2` + 按 size 的 `top: size/2-1px` + `translateY(-50%)`），不占 flex 行宽；Vue 运行时样式曾把它当静态 flex 项并加 `padding-inline-end`（那是 PowerSearch bottom-sheet 触发器的 `endSection`，属于另一套布局） | `power-search-runtime.css` 把 `.astryx-power-search__end-lane` 改为绝对定位 + 按 `[data-size]` 的 top/transform，去掉 padding；输入框恢复整行宽度、lane 与官方同位 |

三者都属「共享盒类 / 组件基样式与组件覆盖的层叠方向」问题（`docs/02-porting-conventions.md` §15），
组件 DOM（L2）与声明面（L3）未变。

NestedEditor 本轮按要求暂缓自动验收。
