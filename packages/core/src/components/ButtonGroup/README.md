# ButtonGroup

> 官方来源：`@astryxdesign/core@0.7.17` `src/ButtonGroup/ButtonGroup.tsx`（265 行）、
> `src/ButtonGroup/ButtonGroupContext.ts`、`src/ButtonGroup/index.ts`、
> `src/ButtonGroup/ButtonGroup.doc.mjs`。
> Vue 实现：`packages/core/src/components/ButtonGroup/`。

连接式按钮组：根 `<div role="group">`，成员（Button / IconButton）通过组上下文自动获得
首尾圆角、分隔线、组尺寸与组禁用；组是**单个 Tab 停靠点**，方向键 / Home / End 在成员间移动焦点。

## 文件

| 文件 | 内容 |
| --- | --- |
| `ButtonGroup.vue` | 组容器 SFC（容器样式 + context provide + 键盘接线） |
| `ButtonGroup.types.ts` | `ButtonGroupProps` |
| `ButtonGroupContext.ts` | `ButtonGroupContext` / `useButtonGroup` / `ButtonGroupContextValue` |
| `useGroupFocus.ts` | 官方 `useListFocus` 的 ButtonGroup 子集（roving tabindex + 方向键） |
| `ButtonGroup.fixtures.ts` | parity fixtures（6 条） |
| `ButtonGroup.test.ts` | vitest（11 cases） |
| `index.ts` / `README.md` | 导出集合 / 本文件 |

## 官方 prop → Vue 用法对照

| 官方 prop | Vue |
| --- | --- |
| `children`（Button / IconButton 成员） | **默认插槽** |
| `label` | `label` prop（渲染为 `aria-label`） |
| `orientation` | `orientation` prop（`'horizontal' | 'vertical'`，默认 `horizontal`） |
| `size` | `size` prop（`'sm' | 'md' | 'lg'`，默认 `md`；成员未显式传 `size` 时继承） |
| `elevation` | `elevation` prop（默认 `none`；阴影落在组容器上，成员 `data-elevation` 为 `none`） |
| `isDisabled` | `isDisabled` prop（组 `aria-disabled="true"` + 成员全禁用） |
| `onKeyDown` / `onFocus` | 原生事件透传；Vue 版在调用方 handler 前后组合组内导航（官方 `composeEventHandlers` 语义） |
| `xstyle` | 普通 CSS 对象，合并进根内联样式 |
| `class` / `style` / `aria-*` / `data-*` | attrs 透传合并 |

### 事件

无自定义事件；键盘导航内部处理，调用方的 `@keydown` / `@focusin` 仍会收到事件
（官方 `composeEventHandlers` 的组合语义）。

## DOM / 主题契约

根元素：

```html
<div class="astryx-button-group"
     data-size="md" data-orientation="horizontal" data-elevation="none"
     role="group" aria-label="…" [aria-disabled="true"]>
  …成员 Button…
</div>
```

- 稳定类 `.astryx-button-group` + `themeProps('button-group', {size, orientation, elevation})`
  反射 `data-*`（逐字符对齐官方）。
- 垂直：内部修饰类 `.astryx-button-group--vertical`（`flex-direction: column`）。
- 触摸按压跟踪时 `.astryx-button-group--tracking`（`position: relative`，官方组 tracker
  的 containment；tracker 未移植，见未覆盖）。
- 组内 Button 由上下文附加内部修饰类 `astryx-button--grouped` /
  `--group-horizontal|vertical`（圆角/分隔线 CSS 在 Button.vue，官方同样写在 Button.tsx）。

## 键盘 / 焦点（官方 useListFocus 的 ButtonGroup 子集）

- 成员选择器：`button, a[href], [tabindex]`（含 `href` 的 Button）；
- 单 Tab 停靠点：恰好一个成员 `tabindex="0"`，其余 `-1`；全禁用组**仍保留一个**
  Tab 停靠点（`oneTabStopAmong`：优先已持有停靠点者 → 第一个可用成员 → 第一个成员）；
- ArrowLeft/Right（horizontal，RTL 反向）、ArrowUp/Down（vertical）移动并回绕；
  Home/End 跳首尾；跳过 `aria-disabled` 成员；
- 边界：忽略从嵌套 `[role=group]` / `[popover]` 冒泡上来的按键；
- Vue 在 `onMounted` / `onUpdated`（nextTick）后同步停靠点；SSR 不触碰 DOM。

## 已登记偏差

| 位置 | 原因 | 影响 |
| --- | --- | --- |
| `xstyle` | 官方 StyleXStyles → Vue 普通 CSS 对象（ADR-5） | 语义等价 |

## 未覆盖 / 后续（GAP 编号见 docs/09）

- `useListFocus` 的 PageUp/PageDown 翻页、隐藏元素可见性过滤、caret guard、
  `focusFollowsLastInput`、Escape 处理（ButtonGroup 官方配置未开启这些项）。

### ref 转发

官方 `ref` 指向根 `<div>`；Vue 版 `defineExpose({el})`（`el` 为根元素）。

## 示例

```vue
<script setup lang="ts">
import {Button} from '@syntrofic/core/Button';
import {ButtonGroup} from '@syntrofic/core/ButtonGroup';
import {IconButton} from '@syntrofic/core/IconButton';
</script>

<template>
  <ButtonGroup label="Actions">
    <Button label="Copy" />
    <Button label="Cut" />
    <Button label="Paste" />
  </ButtonGroup>

  <ButtonGroup label="Approve action" size="sm" elevation="med">
    <Button label="Allow once" variant="primary" />
    <IconButton label="More" icon="…" variant="primary" />
  </ButtonGroup>
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/ButtonGroup/ButtonGroup.test.ts
node scripts/parity/parity-dom.mjs ButtonGroup
node scripts/parity/parity-css.mjs ButtonGroup
```

结果见 `docs/parity/ButtonGroup.md`（另含「ButtonGroup + 真实 Button 成员」的自定义
DOM 对照 4/4，因 harness 无法把 React 元素作为 fixture children 传入）。
