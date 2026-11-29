# Typeahead / BaseTypeahead / TypeaheadItem（Vue 3 移植）

> 官方来源：`@astryxdesign/core@0.7.17` → `.reference/node_modules/@astryxdesign/core/src/Typeahead/`
> （`Typeahead.tsx` 918 行、`BaseTypeahead.tsx` 2529 行、`TypeaheadItem.tsx` 180 行、
> `types.ts`、`createStaticSource.ts`）。一致性报告：`docs/parity/Typeahead.md`。

## 文件

| 文件 | 说明 |
| --- | --- |
| `Typeahead.vue` | 带样式的入口（Field 壳 + token + 输入 lane + 尾部 lane） |
| `BaseTypeahead.vue` | 无样式内核（输入 combobox + 结果菜单 + 搜索/键盘） |
| `TypeaheadItem.vue` | 默认结果行 |
| `Typeahead.types.ts` | SearchableItem / SearchSource / 三个组件的 Props 与 Handle |
| `createStaticSource.ts` | 静态数组 → 同步 SearchSource |

## API 映射（ADR-5）

| 官方（React） | Vue |
| --- | --- |
| `searchSource` | 同名 prop（对象含 `search` / `bootstrap` / `cancel`） |
| `value` + `onChange(value)` | `value` + `emit('change', value)` + `update:value` |
| `onChangeQuery` / `onOpenChange` | `emit('changeQuery', q)` / `emit('openChange', open)`，也可传同名 prop |
| `renderItem(item)` | 同名 prop，返回 VNode / 组件 / 文本 |
| `item.element` | 同（优先于 `renderItem` 与默认行） |
| `handleRef` | `defineExpose({focus, blur, open, close})` |
| `menu`（listbox/dialog info） | 同名 prop；Typeahead 传入 listbox id 以对齐 aria-controls |

## 行为要点

- Bootstrap：`hasEntriesOnFocus`（默认 true）在 focus 且无结果时调用 `searchSource.bootstrap()`；
  `search` 有 `minQueryLength` / `debounceMs` / `maxMenuItems`，新查询会 `searchSource.cancel()`。
- 键盘：ArrowUp/Down/Home/End 移动高亮、Enter 提交、Escape 关闭、Tab 关闭。
- 结果项按 `item.auxiliaryData.group` 渲染分组标题；空态/加载态分离。
- aria：input `role=combobox` + `aria-expanded` + `aria-controls=listbox` +
  `aria-autocomplete=list` + `aria-activedescendant`（打开时）；listbox `role=listbox`，
  option `role=option`/`aria-selected`。Typeahead 的 token 按钮以
  `aria-labelledby="fieldLabelId tokenValueId"` 命名，输入框 `tabindex=-1` 成为 overlay。
- **`item.action`（spec:AST-058）**：类型面保留官方字段，但固定官方 0.7.17 的
  typeahead 面板尚未 adopt grid，也不渲染该控件；Vue 版与官方完全一致——条目仍按
  普通 `role=option` 行渲染，并在开发期警告一次 “does not render yet”。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

1. **listbox id 形状**：官方 BaseTypeahead 在 Typeahead 内部时的 `useId()` 落在另一个
   React tree id（`_R_2ddH1_`），L2 的悬空 `aria-controls` 逐字符比较要求同形；Vue 版
   按 base=0 映射为该字面值（其他实例带 root 前缀保持唯一）。见 parity 文档。
2. **Token**：官方 Token 组件未移植；Vue 版按官方 SSR DOM 内联最小 token
   （`astryx-token` + `data-color/data-size` + 隐藏 label span）。清除按钮用 `../Button`
   （官方内嵌 Tooltip 的悬空描述 id 无法对齐 → 含 value 的 fixtures 不进 L2）。
3. **菜单**：支持 listbox 渲染回调及具名 dialog。Dialog 负责接管和归还焦点；
   渐进列表高度随锚点位置受限。官方 v0.7.17 未提供独立 BottomSheet 变体。
4. **`SearchContext.update` 渐进结果**：每次上报是该查询的完整列表；后续列表须保留已显示的行再追加。过时的更新被忽略，违反追加约定的列表仍显示并发出警告。
5. `useOptimistic`、Tooltip（`hasClear`/tooltip 变体）、`isLoading` 内部状态、
   焦点返回链细节未移植。
