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
