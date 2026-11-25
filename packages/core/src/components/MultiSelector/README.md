# MultiSelector（Vue 3 移植）

> 官方来源：`@astryxdesign/core@0.7.17` → `.reference/node_modules/@astryxdesign/core/src/MultiSelector/`
> （`MultiSelector.tsx` 2897 行 + `hooks.ts` 395 + `types.ts`）。一致性报告：
> `docs/parity/MultiSelector.md`。

## API 映射（ADR-5）

| 官方（React） | Vue |
| --- | --- |
| `value: string[]` + `onChange(value, change?)` | `value` + `emit('change', value, change?)` + `update:value`（`v-model:value`） |
| `changeAction(value)` | 同名 prop，乐观更新展示和忙碌状态，表单值跟随调用方 |
| `triggerDisplay` / `formatValue` / `maxBadges` | 同名 props（count / labels / badges 三种关闭态展示） |
| `hasSelectAll` / `selectAllLabel` | 同名 props |
| `renderTrigger(triggerProps)` | 同名函数 prop（单测覆盖；未进 L2 fixtures） |
| `handleRef` | 接受回调、Vue ref 或 `{current}`。模板引用也提供 `open`、`close`、`toggle` 和 `isOpen` |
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
- aria：trigger `role=combobox` + `aria-haspopup=listbox` 或 action grid +
  `aria-expanded` + `aria-controls` + `aria-activedescendant`；listbox 带
  `aria-multiselectable`；`hasSearch` 时 combobox 语义移到搜索框。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

1. **InputGroup 分支**：控件直接加入输入组并继承组的禁用状态和可访问名称。
   组内局部说明保留可访问 ID。组内布局和真实读屏待验收。
2. **option `action` 网格**（AST-058）：角色在实例首次出现操作后保持 grid。
   交互单元和完整键盘行为待验收。
3. `hasCreate` 渲染 Create 行并发出创建回调。
4. `useIndicator`、菜单按压和溢出测量仍待对齐。
5. 支持自适应 BottomSheet；popover 的选中项覆盖测量仍待接线。
6. `triggerDisplay='badges'` 的 Badge 复用 `../Badge`（DOM 与官方一致，L2 已覆盖）。
