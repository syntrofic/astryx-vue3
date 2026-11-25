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
| `handleRef` | 接受回调、Vue ref 或 `{current}`。模板引用也提供 `focusTypeahead` 和 `blurTypeahead` |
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
  焦点恢复、`components.*` 覆盖组件、模态内播报路由。
  NestedEditor 复用 TreeList，在弹层与 sheet 中编辑任意深度的子过滤器。
  逐条登记在 `docs/parity/PowerSearch.md`。
- 未覆盖：status icon、disabledMessage tooltip、`tokenOverflowBehavior='unfocusedLayer'`、
  日历 provider（gregory 固定）。
