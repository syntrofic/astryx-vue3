# Tokenizer

多选 tag 输入：搜索数据源、把选中项渲染为可移除的 token，并在字段内继续输入搜索。
官方来源：`@astryxdesign/core@0.7.17` `src/Tokenizer/Tokenizer.tsx`（2573 行）+
`TokenizerBottomSheet.tsx`（1129 行，触摸呈现）+ `useEndLaneReserve.ts`。

Vue 版复用了已完成的 **Token / Field / BaseTypeahead / Spinner / OverflowList /
Button / Icon**，不重复实现搜索框、菜单、输入盒或 token 样式。

## 基本用法

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {Tokenizer, createStaticSource, type SearchableItem} from '@syntrofic/core';

const people: SearchableItem[] = [
  {id: 'jane', label: 'Jane Doe'},
  {id: 'sam', label: 'Sam Lee'},
];
const source = createStaticSource(people); // 或任意 SearchSource
const members = ref<SearchableItem[]>([]);
</script>

<template>
  <Tokenizer
    label="Team members"
    description="Add up to five people"
    placeholder="Search people…"
    :search-source="source"
    v-model:tokens="members"
    :max-entries="5"
    has-clear />
</template>
```

受控 / 非受控：

```vue
<!-- 受控（官方 `value` + `onChange` 签名；同时提供 update:value / update:tokens） -->
<Tokenizer label="Tags" :search-source="source" :value="tags" @change="onChange" />
<!-- 受控（Vue 别名 tokens） -->
<Tokenizer label="Tags" :search-source="source" v-model:tokens="tags" />
<!-- 非受控 -->
<Tokenizer label="Tags" :search-source="source" :default-value="[design]" />
```

`change` 的第二个参数是官方 `TokenizerChange`（`{type: 'add' | 'create' | 'remove' | 'reorder', item?}`），
每次变更同时发 `update:value` / `update:tokens`。

## props → 插槽映射（官方 ReactNode / 渲染函数）

| 官方 prop | Vue |
| --- | --- |
| `renderItem(item)` | 同名 prop，或 `#item="{item}"` 作用域插槽（插槽优先） |
| `renderToken(item, onRemove)` | 同名 prop，或 `#token="{item, onRemove, isDisabled}"` |
| `startIcon`（ReactNode / IconType） | 同名 prop（图标名 / 组件 / VNode），或 `#start-icon` |
| `endContent` | 同名 prop，或 `#end-content` |
| `emptySearchText` | 同名 prop（文本/组件） |
| `handleRef`（命令式句柄） | `ref` 上的 `focus() / blur() / open() / close()`（`defineExpose`） |
| `ref`（DOM 引用） | `ref` 上的 `el`（实际 combobox input） |
| `children` | 不适用（默认内容由 `value` 驱动） |

## 行为

- **输入提交**：输入框聚焦即按 `hasEntriesOnFocus` bootstrap，输入按 `debounceMs` 搜索；
  `ArrowDown/Up/Home/End` 移动高亮，`Enter` 选中高亮项 → 追加 token 并清空查询，`Escape` 关闭。
  无高亮行时 Enter 选中第一行；`hasCreate` 且无结果时 Enter 直接把键入文本创建为 token。
  （菜单/键盘/搜索逻辑在 `BaseTypeahead`。）
- **退格删除**：输入为空时 `Backspace` 删除最后一个 token（`update:value` + `change`）。
- **粘贴拆分**（Vue 扩展；官方无此行为）：`hasCreate` 时，粘贴含 `, ; 换行 制表` 的文本会拆成
  多个新 token；无 `hasCreate` 或只有一段文本时保持原生粘贴。
- **删除 token**：默认 `Token` 的删除按钮 `aria-label="Remove {label}"` +
  `data-astryx-token-remove`；`renderToken` / `#token` 时由调用方提供 `onRemove`。
- **Clear all**：`hasClear` 且存在可移除 token 时，尾部队列出现 “Clear all” 按钮，清空并播报
  “All items removed”。
- **折叠溢出**：`tokenOverflowBehavior="unfocusedInline"` 时，未聚焦以 `OverflowList` 折叠为
  “+N more”，聚焦后就地展开；`"unfocusedLayer"` 从折叠字段展开锚定浮层。
- **状态 / Field 连线**：`status` / `statusVariant` / `description` / `isRequired` / `isOptional`
  与其它 Field 控件一致，经 `inputID` / `descriptionID` / `status.messageID` 连到 combobox input。
- **播报**：增删 token 经共享 `useAnnounce()` polite 播报（官方 en fallback 文案）。
- **呈现方式**：`presentation='popover'` 始终 inline combobox；`'bottom-sheet'` 渲染字段盒
  trigger（`aria-haspopup="dialog"` / `aria-expanded`）+ 底部 sheet（搜索框、`role="checkbox"`
  行、create 行、Clear all / Save）；`'adaptive'` 在紧凑视口 + 粗主指针下用 sheet，否则
  popover。SSR/水合首帧 adaptive 解析为 popover。呈现切换时焦点在 combobox 与 trigger
  之间交接（官方 handoff 语义）。
- **sheet 二次确认**：Clear all 与脏 draft 的 swipe/scrim/Escape 关闭都先弹
  `SheetConfirmation`（官方共享内部组件；Tokenzier/PowerSearch 共用）。确认清空播报
  “All items removed”；取消/Keep editing 保持编辑。
- **渐进长列表**：首屏 50 行，滚动到距底部 200px 或焦点到达最后已渲染行时渲染下一批；
  `data-rendered-count` / `data-total-count` 与 `aria-setsize/posinset` 反映整集。
- **busy / 结果数播报**：`useBusyAnnouncement` 每次 busy 开始播报 “Loading” 一次并在结果
  播报前撤回；每次搜索 settle 按搜索编号播报一次结果数。
- **触摸拖拽收起键盘**：`useDismissSearchOnTouchDrag` 在结果列表的单指竖直拖拽时把焦点
  移出搜索框（交给 sheet panel），查询保留。

## 验收

```bash
export PATH=$REPO_ROOT/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Tokenizer     # 48/48 ✅
node scripts/parity/parity-css.mjs Tokenizer                          # keys 57 · ✅57 · ⚠️0 · ❌0
node scripts/parity/parity-dom.mjs Tokenizer                          # fixtures 20 / ❌ 0
node scripts/audit-contract.mjs                                       # 6 件套 ✅
```

## 偏差 / TEMP-PENDING（完整版见 `docs/parity/Tokenizer.md`）

1. **bottom-sheet 呈现**：trigger 字段、sheet 搜索/checkbox 行/create 行/
   Clear all / Save、draft 一次性提交与焦点 handoff、Clear all / discard 二次确认、
   渐进长列表（每批 50 行）、busy/结果数播报、触摸拖拽收起搜索键盘均已实现；
   剩余：`searchSource` 串行/取消的最小实现、模态内播报路由
   （见 docs/parity/Tokenizer.md）。
   - **行 `action` 控制按官方不渲染**：`SearchableItem.action` 类型字段存在，但固定
     官方 0.7.17 的 bottom-sheet 行尚未 adopt 它；Vue 版与官方一致，只渲染条目本身，
     并在开发期警告一次 “does not render yet”。
2. **尾部队列宽度测量**使用共享 `observeResize` 更新字段的 CSS 留白。
3. **焦点重定向**覆盖 inline 删除按钮与触摸收起键盘路径。自定义弹出菜单归还焦点仍待移植。
4. **禁用原因与状态提示**使用共享 Tooltip。0.7.23 为每个实例的菜单生成独立 ID，`aria-controls` 在水合后保持不变。自定义 `menu.id` 时请确保同页唯一。
5. **i18n runtime 未移植**：固定官方 en fallback 文案。
6. **InputGroup 组合**接入共享横向滚动与禁用上下文。边缘遮罩和焦点滚动仍待移植。
7. **Token 锁定 context**（PowerSearch 组合）未移植：所有 token 视为可移除。
8. 忙碌 Spinner：idle 态按官方 DOM 镜像（Vue `Spinner` 组件把 `role` 固定为 `progressbar`，
   官方允许 `role="img"` 覆写），busy 态复用 `Spinner` 组件；busy 播报经新增的
   `composables/useBusyAnnouncement.ts`（页面级 region）。
9. 键入文本用受控 `query` 传给 `BaseTypeahead`：Vue 版 BaseTypeahead 的 `value` 绑定会在自身
   重渲染时把 DOM 值拉回 prop，受控跟踪保证搜索期间输入内容不被清空（建议后续在
   BaseTypeahead 内修正）。
10. `hasCreate` 在查询长度低于 `minQueryLength` 时不显示 “Create X” 行（Enter 直接创建仍可用）。
