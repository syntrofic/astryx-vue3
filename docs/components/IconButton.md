# Icon Button

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Action / Button · 官方源码 `IconButton`（68 行）

A button that shows only an icon with no visible text. Use IconButton in toolbars, table rows, and compact UI where space is tight and the icon is universally understood.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Accessible label. Used as aria-label (not rendered as visible text). |
| `icon` | `ReactNode` | ✅ | `` | Icon element rendered inside the button. An Astryx Icon with no explicit size defaults to sm for sm/md buttons and md for lg buttons. |
| `variant` | `'primary' \| 'secondary' \| 'ghost' \| 'destructive'` |  | `'secondary'` | Visual style variant. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Size variant. |
| `elevation` | `'none' \| 'low' \| 'med' \| 'high'` |  | `'none'` | Resting shadow depth. The most common FAB shape is an icon-only button, so raise it with `low`/`med`/`high` for a floating action button. `none` is the default flat button. |
| `isLoading` | `boolean` |  | `false` | Shows a loading spinner and blocks re-activation while staying focusable (aria-busy + aria-disabled, not native disabled). |
| `isDisabled` | `boolean` |  | `false` | Disables the button. Uses aria-disabled instead of native disabled so the button stays focusable. |
| `tooltip` | `string` |  | `` | Tooltip text shown on hover and keyboard focus. It also describes the button, unless it repeats the button's accessible name. |
| `onClick` | `(e: MouseEvent) => void` |  | `` | Standard click handler. |
| `clickAction` | `(e: MouseEvent) => void \| Promise<void>` |  | `` | Async click handler with automatic loading state. |
| `isInterruptible` | `boolean` |  | `false` | Keep the button clickable while a clickAction is pending: the spinner and aria-busy still show, but the button is not disabled and the action is not deduped, so a re-click lands and interrupts the in-flight action with a fresh one. Use it for interruptible actions, not fire-once actions (submit, save, pay). |
| `width` | `SizeValue` |  | `` | Width of the button. Numbers are treated as pixels, strings are used as-is. Without it the button keeps its icon-only aspect, square by default; with it the button takes that width. |
| `type` | `'button' \| 'submit' \| 'reset'` |  | `'button'` | HTML button type attribute. |
| `name` | `string` |  | `` | HTML name attribute for form submission. |
| `value` | `string \| number \| readonly string[]` |  | `` | HTML value attribute for form submission. |
| `form` | `string` |  | `` | Associates the button with a form element by ID. |
| `href` | `string` |  | `` | When provided, renders the button as a link element (<a> or custom link component). A disabled IconButton still renders a <button>. |
| `as` | `ComponentType` |  | `` | Custom link component to use when href is provided (e.g. Next.js Link). |
| `target` | `string` |  | `` | HTML target attribute when rendered as a link (e.g. "_blank"). |
| `rel` | `string` |  | `` | HTML rel attribute when rendered as a link (e.g. "noopener noreferrer"). |

**关键词**：`icon-button`、`icon`、`button`、`toolbar`、`action`、`compact`

## Vue 用法

# IconButton

> 官方来源：`@astryxdesign/core@0.7.17` `src/IconButton/IconButton.tsx`（33 行）、
> `src/IconButton/index.ts`、`src/IconButton/IconButton.doc.mjs`。
> Vue 实现：`packages/core/src/components/IconButton/`。

IconButton 是 Button 的**薄包装**：官方实现只有一行
`<Button {...props} icon={icon} isIconOnly />`，不新增任何 DOM 节点、没有自有样式
（官方 `IconButton.tsx` 无 `stylex.create`）。Vue 版保持同样语义。

## 文件

| 文件 | 内容 |
| --- | --- |
| `IconButton.vue` | 包装组件（无 `<style>`，与官方一致；parity:css 记为 n/a） |
| `IconButton.types.ts` | `IconButtonProps`（`ButtonProps` 去掉 `isIconOnly`/`endContent`，`icon` 必填） |
| `IconButton.fixtures.ts` | parity fixtures（11 条；含 tooltip 3 条） |
| `IconButton.test.ts` | vitest（8 cases） |
| `index.ts` / `README.md` | 导出集合 / 本文件 |

## 官方 prop → Vue 用法对照

| 官方 prop | Vue |
| --- | --- |
| `icon`（ReactNode，必填） | **`icon` 插槽**（fallback：`icon` prop）——插槽优先 |
| `isIconOnly` | 不存在（固定 `true`，与官方类型一致） |
| `children` / `endContent` | 不存在（官方 Omit；默认插槽与 `end-content` 不渲染） |
| 其余 Button props | 原样透传（`label` / `variant` / `size` / `elevation` / `isDisabled` / `isLoading` / `isInterruptible` / `clickAction` / `tooltip` / `href` / `as` / `target` / `rel` / `type` / `name` / `value` / `form` / `xstyle` / `onClick`） |
| `class` / `style` / `aria-*` / `data-*` | attrs 透传，由 Button 合并 |

### 事件 / ref

与 Button 相同：`@click` 透传；`defineExpose` 由 Button 提供
（`el` / `focus()` / `blur()`，通过包装链暴露为组件实例方法）。

## DOM / 主题契约

完全由 Button 产出：根 `<button>`（或 `href` 时的 `<a>`）带
`class="astryx-button astryx-button--icon-only ..."` + `data-variant` / `data-size` /
`data-elevation` / `data-astryx-pressable`，`aria-label=label`（`isIconOnly` 分支）。
不产生额外的 wrapper / class / data 属性。

`tooltip` 原样交给 Button，因此 SSR 注入形态完全继承 Button：按钮后多一个惰性
`<template>` 哨兵；`tooltip` 与可访问名（`isIconOnly` 时 = `label`）不同时，按钮带
悬空 `aria-describedby`（详见 `docs/parity/Button.md`「tooltip 的 SSR 注入」）。

## 已登记偏差

无（薄包装，DOM 与官方 SSR 逐节点一致，11/11 fixtures 通过）。

## 未覆盖

- 官方 `icon` 为 ReactNode，fixtures 用字符串以保持 JSON 可序列化；
  复杂图标元素由 `IconButton.test.ts` 的插槽用例覆盖。
- 继承 Button 的全部已登记偏差 / TEMP-PENDING（截断标签 tooltip / Icon 默认尺寸 / InputGroup / 触摸命中区测量），
  见 `docs/parity/Button.md`。

## 示例

```vue
<script setup lang="ts">
import {IconButton} from '@syntrofic/core/IconButton';
</script>

<template>
  <IconButton label="Settings" icon="⚙" variant="ghost" />
  <IconButton label="Delete" icon="✕" variant="destructive" />
  <IconButton label="Add" icon="+" variant="primary" size="sm" />
  <IconButton label="Upload" variant="ghost" is-loading>
    <template #icon><span>⬆</span></template>
  </IconButton>
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/IconButton/IconButton.test.ts
node scripts/parity/parity-dom.mjs IconButton
node scripts/parity/parity-css.mjs IconButton   # 官方无自有样式 → n/a ✅
```

结果见 `docs/parity/IconButton.md`。

## 一致性

# IconButton 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/IconButton/IconButton.tsx`（33 行）
  + `index.ts` + `IconButton.doc.mjs`
- Vue 实现：`packages/core/src/components/IconButton/`
- 结论：**DOM ✅ / 样式 ✅（n/a）/ 行为 ✅**
- 覆盖：fixtures 11 条 —— default / primary-sm / ghost-lg / destructive /
  loading / disabled / href / elevation，以及 tooltip 3 条（与名称不同 / 相同 /
  ghost-sm）；`icon` 用字符串保持 JSON 可序列化。
- 自动化结果：
  - `parity:dom -- IconButton`：**fixtures 11/11 ✅**
  - `parity:css -- IconButton`：官方 `IconButton.tsx` **无 `stylex.create`**（零声明），
    Vue 版同样无 `<style>` → 工具判为 **n/a ✅**（无多余属性）
  - `vitest run packages/core/src/components/IconButton/IconButton.test.ts`：**8/8 ✅**
- tooltip：官方薄包装原样把 `tooltip` 交给 Button，所以 SSR 注入形态完全继承 Button
  （悬空 `aria-describedby` + 惰性 `<template>` 哨兵；`isIconOnly` → 可访问名 = `label`，
  tooltip 与 `label` 相同时不输出 `aria-describedby` 但仍渲染哨兵）。实现与证据见
  `docs/parity/Button.md` 的「tooltip 的 SSR 注入」一节。
- 已登记偏差：**无**。
  - 官方实现是 `<Button {...props} icon={icon} isIconOnly />` 的薄包装，不新增 DOM、
    不新增样式；Vue 版逐条复刻（`isIconOnly` 固定 true、`icon` 作为插槽/prop 传入）。
  - `class` / `style` / `aria-*` / `data-*` 由 Button 合并透传，无额外 wrapper。
- 未覆盖/后续：
  - fixtures 的 `icon` 为字符串（ReactNode 不可 JSON 序列化）；复杂图标元素由
    `IconButton.test.ts` 的 `icon` 插槽用例覆盖；
- 继承 Button 的已登记偏差（截断标签 tooltip→W10-A01、Icon 默认尺寸→G11、InputGroup 尺寸→G11；
  触摸命中区经 Button 已接线，见 `docs/parity/composables.md` §5），
    InputGroup、触摸命中区测量；见 `docs/parity/Button.md`）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。