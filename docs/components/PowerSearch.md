# Power Search

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Form Controls / PowerSearch · 官方源码 `PowerSearch`（9207 行）

PowerSearch is a structured filter bar where each token represents a field, operator, and value. Use it for complex multi-dimensional filtering when users need to combine multiple search criteria. For simple single-field search, use a text input instead. Host `data-*` attributes, `data-testid` included, reach the primary control: the combobox input in the popover presentation and the trigger button in the sheet presentation. The `components.Token` and `components.Editor` defaults, `PowerSearchToken` and `PowerSearchFilterEditor`, pass them to the token and the editor root.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `config` | `PowerSearchConfig` | ✅ | `` | Configuration defining available fields, operators, and their value types. |
| `filters` | `ReadonlyArray<PowerSearchFilter>` | ✅ | `` | Currently active filters. |
| `onChange` | `(filters: ReadonlyArray<PowerSearchFilter>, changeType: 'add' \| 'edit' \| 'remove', index: number) => void` | ✅ | `` | Called when filters change. changeType is 'add', 'edit', or 'remove'. index is the affected filter's position. |
| `label` | `string` |  | `'Search'` | Accessible label for the search input. |
| `isLabelHidden` | `boolean` |  | `true` | Visually hides the label while keeping it accessible. |
| `placeholder` | `string` |  | `'Search...'` | Placeholder text shown when no filters are selected. |
| `hasAutoFocus` | `boolean` |  | `false` | Auto-focus the input on mount. |
| `hasClear` | `boolean` |  | `true` | Show a clear-all button that removes every editable filter. Read-only filters stay. |
| `isReadOnly` | `boolean` |  | `false` | Prevent adding, editing, or removing filters. |
| `isDisabled` | `boolean` |  | `false` | Disables the entire component. |
| `disabledMessage` | `string` |  | `` | Explains why the search is disabled. With isDisabled, shows a tooltip on hover/keyboard focus and keeps the input focusable via aria-disabled (input stays blocked). Use this instead of wrapping a disabled PowerSearch in Tooltip. Disabled controls swallow the hover events an external Tooltip needs. |
| `status` | `{type: 'warning' \| 'error' \| 'success', message?: string}` |  | `` | Validation status object with type and optional message. |
| `startIcon` | `ReactNode \| IconType` |  | `` | Icon to display at the start of the input, before any filter tokens; pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. Forwarded to the internal Tokenizer. |
| `statusVariant` | `'attached' \| 'detached' \| 'tooltip'` |  | `'attached'` | How the status message is placed relative to the input. attached overlaps directly below the input (bordered treatment); detached floats below as a separate element with spacing; tooltip reveals the message in an info-tip button. |
| `maxTokenLength` | `number` |  | `40` | Max character length for filter value display in tokens. |
| `maxOperatorMenuItems` | `number` |  | `10` | Maximum suggestions shown in string and entity value typeaheads. Does not affect the main field search menu or enum value menus. |
| `maxSearchResults` | `number` |  | `10` | Max ranked results for a non-empty query. Does not affect a field value editor. Browsing with an empty query shows up to 1,000 fields. |
| `menuWidth` | `number` |  | `` | Width in pixels for the main field/search menu. Does not affect field value editors. |
| `popoverSaveButtonLabel` | `string` |  | `'Apply'` | Label for the save button in the edit popover. |
| `timezoneID` | `string` |  | `` | IANA zone a date-only date_absolute value, and each absolute part of a date_range, is read and written in: the day shows, edits and stores (as that midnight) in it; unset, a day is its UTC day. A date_absolute with isDateOnly: false shows and edits its date and time in it; unset, in the viewer's zone. E.g. "America/New_York". Date values are written in the InternationalizationProvider calendar, such as calendar="persian"; filter values stay Unix seconds. |
| `handleRef` | `Ref<PowerSearchHandle>` |  | `` | Imperative handle with focusTypeahead() and blurTypeahead() methods. |
| `endContent` | `ReactNode` |  | `` | Content to display at the end of the input row. Useful for action buttons or other controls. |
| `resultCount` | `number \| string` |  | `` | Number of results matching the current filters. When a number, formatted as "N results". When a string, displayed as-is. Changes are announced to screen readers via a polite live region. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Size of the search input and tokens. |
| `menuWidth` | `number` |  | `` | Maximum width for the operator/value dropdown menu in pixels. |
| `maxOperatorMenuItems` | `number` |  | `` | Maximum number of items displayed in the operator dropdown. |
| `tokenOverflowBehavior` | `'none' \| 'unfocusedInline' \| 'unfocusedLayer'` |  | `'none'` | Controls how tokens overflow when the container is too narrow. Forwarded to Tokenizer. |
| `onFocus` | `(e: React.FocusEvent) => void` |  | `` | Fires when focus enters the search input. |
| `onBlur` | `(e: React.FocusEvent) => void` |  | `` | Fires when focus leaves the search input. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization. Must be a stylex.create() value. |
| `presentation` | `'popover' \| 'bottom-sheet' \| 'adaptive'` |  | `'adaptive'` | How the field presents filter editing. adaptive (the default) uses the bottom sheet on compact touch screens and the popover otherwise, resolved the same way Selector resolves it; the server render and the hydrating render are the popover. popover is the tokenizer field with its typeahead and the editor popover on every device. bottom-sheet makes the whole field, on every device, one trigger showing display-only filter tokens: it opens a Filters sheet listing the filters as rows that edit or remove a filter, with Add filter, Done, and Clear all (which asks first and keeps read-only filters); an Add filter sheet with the fields (or the content search with inline suggestions) opens above it, and a value step that stages operator → value and confirms from its footer opens above that. Dismissing a step reveals the one beneath. The flow edits a draft: adding, editing and removing filters and Clear all change the draft, and onChange is called when Done applies it, once per edit in order; dismissing the flow with a changed draft asks before discarding it. List values edit through the Tokenizer's own sheet. In the sheet presentation menuWidth and tokenOverflowBehavior have no surface to act on and warn in development. Pass presentation="popover" to keep the tokenizer field and the editor popover on every device. |

**关键词**：`powersearch`、`search`、`searchbar`、`filter`、`filterbar`、`faceted`、`querybuilder`、`structured`、`omnibar`

## Vue 用法

# PowerSearch（Vue 3 移植）

> 官方来源：`@astryxdesign/core@0.7.17` →
> `.reference/node_modules/@astryxdesign/core/src/PowerSearch/`
> （`PowerSearch.tsx` 1749 行、`PowerSearchBottomSheet.tsx` 2572 行、
> `PowerSearchEditPopover.tsx` 1030 行、`PowerSearchValueEditor.tsx` 1200 行、
> `usePowerSearchConfig.ts` 636 行、`usePowerSearchSource.ts` 300 行 … 目录合计 9901 行）。
> 一致性报告：`docs/parity/PowerSearch.md`。

## 文件

| 文件 | 说明 |
| --- | --- |
| `PowerSearch.vue` | 主组件：Field 外壳 + tokenizer 字段 + 字段建议下拉 + token 编辑弹层 |
| `PowerSearchToken.vue` | 公开：默认过滤器 token（field: operator + 加粗值） |
| `PowerSearchFilterEditor.vue` | 公开：默认过滤器编辑器（Selectors + 值编辑器 + 页脚） |
| `PowerSearchTokenChip.vue` | 内部：token 本体（可编辑 / 纯展示两个分支） |
| `PowerSearchBottomSheet.vue` | 内部：触摸呈现（三张可堆叠 sheet + content-search + 二次确认） |
| `PowerSearchPlusIcon.vue` | 内部：官方私有 PlusIcon（one-tap 字段行尾加号） |
| `PowerSearchEditPopover.vue` | 内部：编辑器内容（field/operator Selector + ValueEditor） |
| `PowerSearchValueEditor.vue` | 内部：按 `OperatorValue['type']` 分发值编辑器 |
| `PowerSearchBusySpinner.vue` | 内部：EndLane 的 idle Spinner 同构 DOM（见偏差 3） |
| `PowerSearch.types.ts` | 官方 `types.ts` + `PowerSearchProps` 的类型全量移植 |
| `PowerSearch.strings.ts` | 共享 i18n 接线：注册 8 份官方 `generated-english` catalog + 按消费模块分组的 `usePowerSearchStrings()`（`search` / `sheet` / `editor` / `valueEditor` / `format`） |
| `internalConfig.ts` / `powerSearchSource.ts` | 官方 `useInternalConfig` / `usePowerSearchSource` 的纯函数等价物 |
| `powerSearchConfig.ts` | 官方 `usePowerSearchConfig` / `createPowerSearchConfig` |
| `powerSearchSheetUtils.ts` | 官方 sheet 纯查询辅助（`fieldMatchesQuery` / `createSheetSuggestionSource`） |
| `format.ts` | 官方 `formatFilterValue` / `formatTokenValue` / `powerSearchDateZone`；文案经 `PowerSearchFormatStrings`、locale 由调用方传入（纯函数，不读 Provider） |
| `power-search-runtime.css` | 运行时适配样式（官方属 Tokenizer/Field 的声明，见下；由 `PowerSearch.vue` 的 `<style>` `@import`） |
| `PowerSearch.fixtures.ts` 等 | parity:dom 输入（14 + 5 条） |

## API 映射（ADR-5）

| 官方（React） | Vue |
| --- | --- |
| `config` / `filters` | 同名 props（受控；`filters` 变化由调用方驱动） |
| `onChange(filters, changeType, index)` | `emit('change', filters, changeType, index)` |
| `label` / `placeholder` / `isLabelHidden` / `hasClear` / `isReadOnly` / `isDisabled` / `size` / `status` / `statusVariant` / `resultCount` / `endContent` | 同名 props |
| `onFocus` / `onBlur` | 同名 prop 回调 + `focus` / `blur` 事件 |
| `handleRef` | `defineExpose({focusTypeahead, blurTypeahead})` |
| `startIcon` / `field.icon` / `endContent` | VNode / 组件 / 字符串；`startIcon` 字符串按语义图标名解析 |
| `components.Token` / `components.Editor` | 同名覆盖（Vue `Component`；props 与官方逐条对齐） |
| `data-testid` | Vue 侧同名 attr 被编译器映射为驼峰 `dataTestid`（组件读两者），落到 combobox input |
| `xstyle` | 内联样式合并 |
| `className` / `style` / 其它 `data-*` / `aria-*` | `class` / `style` 落到 Field 根；其余落到 combobox input（官方经 Tokenizer rest 同语义） |

## 用法

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {PowerSearch} from '@syntrofic/core';
import type {PowerSearchConfig, PowerSearchFilter} from '@syntrofic/core';

const config: PowerSearchConfig = {
  name: 'IssueSearch',
  contentSearchFieldKey: 'title',
  fields: [
    {
      key: 'title',
      label: 'Title',
      operators: [{key: 'contains', label: 'contains', value: {type: 'string'}}],
    },
    {
      key: 'status',
      label: 'Status',
      group: 'Meta',
      operators: [
        {
          key: 'is',
          label: 'is',
          value: {
            type: 'enum',
            values: [
              {value: 'open', label: 'Open'},
              {value: 'closed', label: 'Closed'},
            ],
          },
        },
      ],
    },
  ],
};

const filters = ref<PowerSearchFilter[]>([]);
function handleChange(next: readonly PowerSearchFilter[]) {
  filters.value = [...next];
}
</script>

<template>
  <PowerSearch
    :config="config"
    :filters="filters"
    :result-count="42"
    @change="handleChange" />
</template>
```

## 行为要点

- **字段选择（主路径）**：`BaseTypeahead` 提供 `role=combobox`（input）+
  `aria-expanded` / `aria-controls` / `aria-autocomplete=list` / 打开时
  `aria-activedescendant`；下拉 `role=listbox`，选项 `role=option` +
  `aria-selected`；分组按 `field.group` 渲染组标题。键盘：ArrowUp/Down
  循环高亮、Home/End、Enter 选择、Escape 关闭、Tab 关闭。
- **搜索源**（`powerSearchSource.ts`）逐条对齐官方：空 query 浏览全部字段
  （按 `ungroupedFirst` 分组）；非空 query 匹配 field 名 / `typeaheadAliases` /
  `"{field} {operator}"` / `"{field} {operator} {value}"` / `"{field} {value}"`；
  `contentSearchFieldKey` 在无精确匹配时置顶内容搜索条目；非空 query 结果按
  `maxSearchResults` 截断，空 query 浏览上限 1000（`MAX_BROWSE_MENU_ITEMS`）。
- **token**：点击编辑（`aria-haspopup=dialog` + `aria-expanded`），× 移除；
  `empty` operator 无 `Editor` 覆盖时点击即提交（同官方）；
  `aria-label` 使用 token 全文（`"Status: is Open"` / `"Remove Status: is Open"`）。
- **键盘移除**：输入为空时 Backspace 移除最后一个可移除 token；
  clear-all 只移除可编辑过滤器（read-only 保留）。
- **触摸呈现**：`presentation='bottom-sheet'`（或 adaptive 在紧凑粗指针下）渲染
  trigger 字段 + 三张可堆叠的独立 `BottomSheet`：Filters（行删除 / Clear all /
  Done）→ Add filter（分组字段 + content-search + 1000 行浏览上限）→ value
  （Selector 操作符 + 值编辑器 + Cancel/Apply）。关闭顶层露出下层，无 Back 按钮。
  Clear all 与脏 draft 关闭先二次确认（共享 `SheetConfirmation`）；Done 把草稿
  编辑日志按顺序回放到字段最新 filters 上。sheet 打开期间结果数变化在 sheet 内播报。
- **编辑弹层**：`Selector` 选 field / operator，值编辑器按类型分发；
  Enter = Apply、Escape = Cancel、`edit` 模式显示 Delete；`empty` operator
  选择即保存；create 模式 layer 无 role，edit 模式 `role=dialog` 且
  `aria-label` 为 token 全文（同官方）。
- **编辑器值类型**：`string`（文本 / 有 `searchSource` 时 Typeahead）、
  `integer` / `float`（NumberInput，min/max/units）、`time`（TimeInput）、
  `enum`（Selector）、`enum_list`（MultiSelector）、`date_relative`（Selector）、
  `date_absolute` / `date_range`（ISO 文本最小等价）、`custom`（覆盖组件）。

## 状态

- 结构 / 样式 / 行为主路径：✅（`parity:dom` 19 fixtures 全过；`parity:css` 51 keys、
  ✅45 + ⚠️6 声明面占位、无 ❌；`vitest` 39 cases 全过）
- i18n：✅ 已接共享 i18n 层（`components/PowerSearch/PowerSearch.strings.ts`）——旧
  `PowerSearch.i18n.ts` 英文 shim 已删除；官方 `generated-english/PowerSearch/*` 7 份 +
  `Tokenizer/Tokenizer.generated` 共 8 份 catalog 在此注册，`usePowerSearchStrings()` 随
  `InternationalizationProvider` 的 locale/overrides 生效、无 Provider 时回退 shipped 英文；
  纯函数 `format.ts` 接收 `PowerSearchFormatStrings` + locale，`resolveOperatorLabel` 接收
  `TranslatorFn`（自定义 operator 的任意 key 由官方同款整份英文回退兜底）。
  剩余：日历 provider（组件仍固定 gregory）
- bottom-sheet 呈现：✅ 三张可堆叠的独立 BottomSheet（Filters / Add filter / value，
  无 Back）+ content-search + 字段分组 + 1000 行浏览上限 + Clear all/discard 二次
  确认 + 结果数播报 + 草稿 Done 回放 + 呈现切换 handoff。剩余缺口：nearest-editable-row
  焦点恢复、nested 编辑器（依赖 TreeList）、`components.*` 覆盖组件、模态内播报路由。
  逐条登记在 `docs/parity/PowerSearch.md`。
- 未覆盖：status icon、disabledMessage tooltip、`tokenOverflowBehavior='unfocusedLayer'`、
  nested 编辑器、日历 provider（gregory 固定）。

## 一致性

# PowerSearch 一致性报告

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
    **39 passed**（24 主路径 + 7 呈现契约：SSR trigger / adaptive 分辨率 /
    open-close / 草稿 Done 回放 / Escape 不提交 / handoff + 7 sheet 行为契约：
    三 sheet 堆叠（Filters 上打开 Add filter / Escape 只关顶层）、字段分组标题、
    content-search（bootstrap / 键入过滤 / 选择进 value 步 / Cancel 返回）/
    1000 行浏览上限 / Clear all 二次确认 / 脏 draft 关闭二次确认）

## 已移植（主路径）

| 子系统 | 官方文件 | 状态 |
| --- | --- | --- |
| 主组件（popover 呈现） | `PowerSearch.tsx` | ✅ Field 外壳 / tokenizer 字段 / 字段建议 typeahead / token 增删改 / EndLane（resultCount + endContent + Clear all + idle Spinner 占位） |
| 类型面 | `types.ts`（443 行） | ✅ 全量（ReactNode → VNode/Component；handleRef → defineExpose） |
| 字段建议 source | `usePowerSearchSource.ts`（300 行） | ✅ 逐条（field / field+operator / field+value / content search / maxSearchResults / 1000 上限 / 分组顺序） |
| 内部 config | `useInternalConfig.ts`（80 行） | ✅ |
| 编辑弹层 | `PowerSearchEditPopover.tsx`（1030 行） | ⚠️ 主路径 ✅（field/operator Selector + ValueEditor + Apply/Cancel/Delete + Enter/Escape + empty 立即保存 + edit dialog 命名）；nested 树编辑器未移植 |
| 值编辑器 | `PowerSearchValueEditor.tsx`（1200 行） | ⚠️ string / integer / float / time / date_relative / enum / enum_list / custom ✅；date_absolute / date_range / string_list / entity_list 最小等价 |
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
- **value 步**：复用 popover 的 `PowerSearchValueEditor`（presentation='bottom-sheet'），
  Selector 切换操作符，Apply/Cancel 在 value sheet 页脚；one-tap（empty 操作符）
  行点击即删除。
- **二次确认**：Clear all 与脏 draft 的关闭走共享 `SheetConfirmation`
  （`components/BottomSheet/SheetConfirmation.vue`，官方 internal 组件）；
  确认清空只改 draft，Done 才上报。
- **结果数播报**：sheet 打开期间 EndLane 的 `resultCountText` 变化在 sheet 内用
  `useAnnounce` 播报（官方「owner 的 effect 在 sheet 打开时保持安静」时序）。
- 行删除 / Clear all 只改 draft，Done 之前不向外上报；Done 把编辑日志按顺序重放
  （`replayDraftEdits`），受控父组件期间新增/删除的 filter 不会被覆盖。

### 仍缺

- 受控更新导致行被移除后的 nearest-editable-row 焦点恢复；
- sheet 内 `NestedEditor`（依赖未移植的 TreeList）与 `components.*` 覆盖组件；
- 模态内播报路由（Vue `useAnnounce` 写页面级 region）。

## 已登记偏差（含原因与影响）

1. **`aria-controls` 的 listbox id 形状（L2 归一化需求）**
   官方 Tokenizer 的 listbox id 来自 React `useId()`，关闭态是悬空引用
   `_R_qbbH1_`；L2 对悬空 id 逐字符比较。Vue 版按与 Typeahead 相同的方式，
   在「首个实例」映射为该字面值，多实例时加 root 前缀保持唯一。
   影响：仅 SSR 悬空引用字面值；打开后的 listbox 仍使用同一 id，行为一致。
2. **交互 token 的 DOM 内联实现**
   官方通过 `TokenNamingContext` 把 action/remove 按钮命名为 token 全文
   （`"Status: is Open"` / `"Remove Status: is Open"`）并把
   `aria-haspopup/aria-expanded` 透传到内部 button；Vue `Token` 组件尚未移植
   naming context 与 button 级 aria 透传。`PowerSearchTokenChip.vue` 的交互分支
   按官方 Token 的 SSR DOM 契约内联渲染（稳定类 `astryx-token` + 官方内部 BEM 类，
   由 Token 的全局样式提供外观），纯展示分支直接复用 `Token` 组件。
   影响：交互 token DOM 与官方逐节点一致；待 Token 组件补齐 naming context 后
可删除该分支（代码内已标 W10-A09）。
3. **EndLane idle Spinner 的同构 DOM**
   官方 `Tokenizer` 的 EndLane 传入 `role="img"` 覆盖 Spinner 的默认
   `role="progressbar"`；Vue `Spinner` 组件不转发 `role`。
   `PowerSearchBusySpinner.vue` 按官方 Spinner SSR DOM（sm/default/idle）内联渲染，
   视觉上由 runtime CSS 隐藏（官方 idleSpinner 同样 `visibility/content-visibility:
   hidden`）。影响：DOM 一致、视觉一致；Spinner 支持 role 透传后可替换。
4. **EndLane 布局**：官方绝对定位 + `useEndLaneReserve` 宽度测量/预留；Vue 版为
   静态 flex 项，不做宽度测量。影响：视觉近似，输入文本不会被结果数覆盖
   （静态排布更保守），但「结果数固定在首行」的细节不同。
5. **运行时适配 CSS 的位置**：官方字段/token/输入盒子样式来自 `Tokenizer`
   组件（其 spec 不属于 PowerSearch）；Vue 版不依赖 Tokenizer 组件，在
   `power-search-runtime.css` 中重建这些声明（逐条取自官方 Tokenizer/Field
   编译产物）。parity:css 只比对官方 PowerSearch 自有 style key（45 ✅ + 6 ⚠️ 占位，无 ❌）。
6. **`data-testid` 命名**：Vue 编译器把 `data-testid` attr 解析为驼峰
   `dataTestid`；组件读取两者并落到 combobox input（官方落到 primary control
   同语义）。
7. **clear-all 按钮 DOM**：官方 `InputClearButton` 内嵌 Tooltip + 悬空
   `aria-describedby` + `role=status` live region；Vue 版复用 `Button`（ghost/sm/
   icon-only）+ 自身 announce。视觉与行为一致，DOM 细节不同：故带过滤器的 L2
   fixtures 使用 `hasClear:false`（Clear all 行为由单测覆盖）。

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
   - 受控更新导致行被移除后的 nearest-editable-row 焦点恢复（官方通过 callback
     ref 记录每行位置）；
   - sheet 内 `NestedEditor`（依赖未移植的 `TreeList`）与 `components.*` 覆盖组件；
   - 模态内播报路由（Vue `useAnnounce` 写页面级 region）；
   - 官方 replace handoff（BottomSheet 栈的 replace 语义，见
     docs/parity/BottomSheet.md）。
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
3. **`disabledMessage` tooltip**：官方在禁用态提供 tooltip；Vue 版接受 prop
   但不渲染浮层（Tooltip 子系统复用未完成）。
4. **`tokenOverflowBehavior='unfocusedLayer'`**：官方的折叠 placeholder + 浮层
   展开未移植；Vue 版始终内联换行（`'none'` 行为）。
5. **nested 过滤器编辑器**：官方 `NestedEditor` 用 `TreeList` 树编辑子过滤器；
`TreeList` 组件已移植（`components/TreeList`），编辑器对 `nested` operator 仍显示占位（W10-A09 接线）；
6. **`string_list` / `entity_list` 值编辑器**：官方用 `Tokenizer`（多选 token
   输入）；Vue 版分别为「逗号分隔文本」「单选 Typeahead 追加」最小等价。
7. **日期值编辑器**：官方 `DateInput` / `DateRangeInput` / `Calendar` 未移植；
   Vue 版 `date_absolute`（含 date+time）与 `date_range` 用 ISO 文本输入最小等价，
   读写仍经 `resolveDateZone` 的官方 zone 语义。
8. **日历 provider**：i18n 已接共享层（2026-11-25，见上表；复数/数字/列表格式
   由共享 ICU 子集与 `Intl` 求值，`locale` 取自 `useLocale()`）。仍未接线的是
   官方 `useCalendarSystem()`：本组件日期格式化固定 `gregory`（`format.ts` 的
   `formatDateAbsolute` 只传 locale/zone）。影响：Provider 指定非 gregory 日历
   时 token 里的绝对日期仍按公历读。
9. **announce 通道**：官方 `useAnnounce` 区分「所在 Dialog/Drawer 的 region」与
   共享 channel；Vue 版用仓库内 `useAnnounce` 的等价实现（结果数变化播报未逐条
   复刻「sheet 退出后再播报」的时序）。
10. **`components.Token` / `components.Editor` 覆盖**：Vue 版按官方 props 形状
    渲染 Vue `Component`；L2 不覆盖（交互 props 无法 fixtures 序列化）。
    `PowerSearchFilterEditor` 因此没有 L2 fixtures（其余 SSR 结构由单测/文档覆盖）。

## 后续建议

1. 先移植 `Tokenizer`（或把其字段 DOM/行为抽为共享子模块），替换
   `power-search-runtime.css` 与 `PowerSearchBusySpinner.vue` 的替代实现。
2. 移植 `DateInput`/`DateRangeInput`/`Calendar` 与 `TreeList` 后补齐 value editor。
3. bottom-sheet 呈现单独排期（依赖 `BottomSheet`、`List`、`Selector`、`TreeList`）。
4. 接入共享 `useCalendarSystem()`，把 Provider 的日历传给
   `formatDateAbsolute`（替换当前固定 gregory）；i18n 接线本身已于 2026-11-25
   完成（见上表）。

---

## L5 视觉回归（Wave 10 收口，2026-11-24/25）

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

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。