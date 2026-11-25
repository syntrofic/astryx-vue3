# Multi Selector

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / Selector · 官方源码 `MultiSelector`（3347 行）

A checkbox dropdown for selecting multiple values from a list. Selected items can display as a count, labels, or badges. Use it for filtering or when presenting a finite set of options where multiple choices are needed.

## 官方 Props

_官方文档未提供 props 表_

**关键词**：`multiselect`、`checkbox`、`dropdown`、`multi`、`picker`、`checklist`、`facet`、`filter`、`select`

## Vue 用法

# MultiSelector（Vue 3 移植）

> 官方来源：`@astryxdesign/core@0.7.17` → `.reference/node_modules/@astryxdesign/core/src/MultiSelector/`
> （`MultiSelector.tsx` 2897 行 + `hooks.ts` 395 + `types.ts`）。一致性报告：
> `docs/parity/MultiSelector.md`。

## API 映射（ADR-5）

| 官方（React） | Vue |
| --- | --- |
| `value: string[]` + `onChange(value, change?)` | `value` + `emit('change', value, change?)` + `update:value`（`v-model:value`） |
| `changeAction(value)` | 同名 prop（无乐观 pending 视觉） |
| `triggerDisplay` / `formatValue` / `maxBadges` | 同名 props（count / labels / badges 三种关闭态展示） |
| `hasSelectAll` / `selectAllLabel` | 同名 props |
| `renderTrigger(triggerProps)` | 同名函数 prop（单测覆盖；未进 L2 fixtures） |
| `handleRef` | `defineExpose({open, close, toggle, isOpen})` |
| `onOpenChange` | `emit('openChange', isOpen)` |
| 选项类型 | 复用 Selector 家族类型（官方 `types.ts` 即 Selector 类型别名） |

受控语义：官方 `value` 是必填受控数组（无 defaultValue），Vue 版保持一致。

## 行为要点

- 关闭态 summary：`count`（"N selected"）、`labels`（"A, B, C, +N"）、
  `badges`（Badge + "+N"）。
- 点击/Enter/Space 切换选中并保持面板打开（多选语义）；Escape/Tab/外部点击关闭；
  ArrowUp/Down/Home/End/PageUp/PageDown 移动高亮；`hasClear` 的 Delete/Backspace
  在关闭态清空（多选）。
- `hasSelectAll` 提供全选/全不选行（`aria-selected` + 勾选框状态）。
- aria：trigger `role=combobox` + `aria-haspopup=listbox`（grid 模式协议未移植）+
  `aria-expanded` + `aria-controls` + `aria-activedescendant`；listbox 带
  `aria-multiselectable`；`hasSearch` 时 combobox 语义移到搜索框。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

1. **InputGroup 分支**：官方在 InputGroup 内不渲染 Field 盒；Vue 版始终渲染 Field
   （组内 DOM 与官方不同，fixtures 未覆盖）。
2. **option `action` 网格**（AST-058，grid role / action cell 键盘模型）未实现；
   对应 style key（`gridRow/optionCell/actionCell/actionCellActive`）已按 spec 声明。
3. `hasCreate` 的 Create 行未实现（接受 prop、不生成行；官方 dev 警告也未移植）。
4. `useOptimistic` / `useTransition`、Tooltip（hasClear/status tooltip/disabledMessage）、
   `useIndicator`、`useMenuPress`/`useMenuOverflow` 测量未移植。
5. BottomSheet / adaptive 呈现、选中项覆盖测量未移植（固定 below/start 锚定）。
6. `triggerDisplay='badges'` 的 Badge 复用 `../Badge`（DOM 与官方一致，L2 已覆盖）。

## 一致性

# MultiSelector 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/MultiSelector/`
  （`MultiSelector.tsx` 2897 行、`hooks.ts` 395、`types.ts`）+ `MultiSelector.doc.mjs`
- Vue 实现：`packages/core/src/components/MultiSelector/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（核心多选语义）**
- 覆盖：fixtures 24 条
  - triggerDisplay：count / labels / badges（含 maxBadges 折叠 +N）（3/3）
  - variant：input / secondary / ghost（3/3）；size：sm / md / lg（3/3）
  - 空值（placeholder）/ 多选（1、2、6 项）/ 对象选项（含 disabled）/ section+divider
  - disabled / readOnly / loading / status（input attached + secondary detached）/
    description+required / hasSearch / htmlName（多隐藏 input，禁用不提交）/
    hasSelectAll / isDefaultOpen（SSR 关闭）/ width
- 自动化结果：
  - `parity:dom -- MultiSelector`：**fixtures ✅ 24 / ❌ 0 · 组件 1/1**
  - `parity:css -- MultiSelector`：**keys 43 · ✅ 43 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
  - `vitest run packages/core/src/components/MultiSelector`：**20/20 ✅**
- 键盘 / aria 对照结论：
  - trigger：`ArrowUp/Down` 打开并落点启用项；打开后循环移动；`Home/End/PageUp/PageDown`；
    `Enter/Space` 切换高亮项（保持面板打开）；`Escape` 关闭；`Tab` 关闭；
    `Delete/Backspace` 关闭态 + `hasClear` 时清空全部。
  - 搜索态：combobox 语义移到搜索输入框（`role=combobox` + `aria-autocomplete=list` +
    `aria-controls` + `aria-activedescendant`），方向键/Enter/Escape 由搜索框处理。
  - aria：trigger combobox + `aria-haspopup=listbox` + `aria-expanded` + `aria-controls`；
    readOnly 去掉 popup 属性并加 `aria-readonly`；disabled 保留 `tabindex=0` +
    `aria-disabled`；listbox `aria-multiselectable="true"`，option `aria-selected`。
  - 与 Selector 的一处**官方差异**已照抄：MultiSelector **没有** `isValueInTriggerName`
    （搜索态不把值并入 trigger 可访问名；labelID 仅在调用方传 aria-labelledby 时给 Field）。
- 已登记偏差：
  1. **InputGroup 分支**：官方在 InputGroup 内直接返回裸控件（无 Field 盒）；Vue 版始终
     渲染 Field 盒，组内 DOM 与官方不同（fixtures 未覆盖 InputGroup 组合）。
  2. **option action 网格**（AST-058）：`hasActions` 时官方把面板切成 `role="grid"` 的
     option/action 双 cell 结构，支持内联按钮与「end 方向键进 action」；Vue 版未实现，
     仅渲染普通 option 行。相关 style key 已按 spec 声明。
  3. **hasCreate**：`Create "<query>"` 行与 `change.type='create'` 回调未实现
     （`change` 的第二参数类型已保留）。
  4. **useOptimistic / useTransition**：无乐观 pending，`isBusy` 仅反映 `isLoading`。
  5. **Tooltip 子系统**：`hasClear` 的清除按钮用 `../Button` 复刻（官方内嵌 Tooltip 的
     惰性哨兵 + 悬空 `aria-describedby` 无法对齐 → hasClear 不进 L2 fixtures）；
     `statusVariant='tooltip'`、`disabledMessage` 仅接受 prop。
  6. **indicator**（`useIndicator('check')`）与菜单按压/溢出测量未移植；勾选框为等价实现
     （`aria-hidden` 装饰 + `data-state`），视觉与官方 CheckboxInput 有差异。
  7. **BottomSheet / adaptive 呈现**、选中项覆盖测量未移植（固定 below/start）。
  8. **i18n**：固定官方 en fallback 文案。
- 未覆盖/后续：
  - `renderTrigger` 自绘控件模式的 L2（函数不可 JSON 序列化，单测覆盖）；
  - `hasCreate` / action 网格 / grid role；
  - `useMultiCombobox` 的完整键盘模型（网格 cell 导航、快照排序、announce 文案）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。