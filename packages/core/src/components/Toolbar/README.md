# Toolbar（工具栏）

> 官方来源：`@astryxdesign/core@0.7.17` `src/Toolbar/Toolbar.tsx`（534 行）+ `Toolbar.doc.mjs`；
> 依赖 Section、SizeContext、列表焦点管理和共享键盘提示。

工具栏容器：2-lane（start/end）/ 3-lane（start/center/end）布局、edge compensation、
roving tabindex + 方向键/Home/End、底部 rail 时把 Tab indicator 下拉。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Toolbar.vue` | Section 包裹 + `role="toolbar"` 内层；lanes、edge compensation 内联变量、键盘导航 |
| `Toolbar.types.ts` | ToolbarProps / ToolbarSize |
| `../../composables/useListFocus.ts` | 共享列表键盘导航和单一 Tab 停靠点 |
| `Toolbar.fixtures.ts` | parity:dom 16 条（内容用 props 传文本，harness 只转发 default slot） |
| `Toolbar.test.ts` | 7 用例 |

## API 映射

| 官方 | Vue |
| --- | --- |
| `startContent` / `centerContent` / `endContent`（ReactNode） | 同名 prop + `#start`/`#center`/`#end` 插槽（插槽优先） |
| `label`（aria-label） | 同名 |
| `size` / `gap` / `orientation` / `variant` / `dividers` / `xstyle` | 同名；size 缺省 'md' |
| `Section` 透传（variant/paddingBlock=2/dividers/className/style/xstyle） | ✅ 使用已移植 Section |
| `ref` | 模板 ref 的 `el` 指向 Section 根 |

## 键盘 / ARIA 对照

| 官方行为 | Vue 版 |
| --- | --- |
| `role="toolbar"` + `aria-label` + `aria-orientation` | ✅ |
| roving tabindex：button/input/a[href]/[tabindex]，boundary 排除嵌套 toolbar/popover | ✅ |
| 方向键（orientation）/ Home / End / wrap / 跳过 disabled | ✅ |
| `hasCaretGuard`：文本输入内的方向键不被劫持 | ✅（简化 caret 判定） |
| 每 lane 的 gap 用内联 CSS 变量（`--x-gap`） | ✅ `--astryx-toolbar-gap` |
| edge compensation：`:has(> [data-astryx-edge-comp]:first-child/last-child)` + 内联 inset 变量 | ✅ 声明逐条转写 |
| 底部分隔线时指示器下拉 | 各列共用一行时落在分隔线上，列换行时贴住当前 Tab |

## 示例

```vue
<Toolbar label="Actions" size="sm" gap="1" dividers="['bottom']">
  <template #start><Button label="Cut" variant="ghost" /></template>
  <template #center><Text>Title</Text></template>
  <template #end><Button label="Settings" variant="ghost" /></template>
</Toolbar>
```

## 验收

```
vitest: 7 用例 ✅
parity:css Toolbar ✅（keys 18 · ✅14 · ⚠️4：动态值/对象值，见 parity 文档）
parity:dom Toolbar ✅16/16
```
