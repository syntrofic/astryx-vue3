# CheckboxInput（复选框）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/CheckboxInput/)
> `src/CheckboxInput/CheckboxInput.tsx`（722 行）、`CheckboxRowPressContext.ts`、`index.ts`、`CheckboxInput.doc.mjs`。
> 一致性报告：[docs/parity/CheckboxInput.md](../../../../../docs/parity/CheckboxInput.md)。

单个布尔（或不确定态）勾选控件，带标签/描述/状态消息/必填与可选标记。

## 文件

| 文件 | 内容 |
| --- | --- |
| `CheckboxInput.vue` | SFC：官方 SSR 同构 DOM + `@layer astryx-base` 样式（指示器 visual 复用 `components/Indicator`；标签复用 `FieldLabel`） |
| `CheckboxInput.types.ts` | `CheckboxInputProps` / `CheckboxInputSize` / `CheckboxInputValue` / `CheckboxInputStatus` 等 |
| `CheckboxInput.fixtures.ts` | parity:dom 输入，19 条 |
| `CheckboxInput.test.ts` | 26 用例：SSR / 变体 / indeterminate / 禁用只读守卫 / changeAction / v-model / indicatorScope 标记 / fine-pointer 按压漆（G29，4 例） |
| `index.ts` | 导出组件与类型（= 官方 `CheckboxInput/index.ts` 集合） |
| `README.md` | 本文件 |

## 默认值（与官方逐条一致）

`isLabelHidden=false`、`isLoading=false`、`isDisabled=false`、`isReadOnly=false`、
`isOptional=false`、`isRequired=false`、`size='md'`；`value` 官方必填（Vue 版省略时为非受控）。

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `label: string` | `label` | 标签文本；`<label for>` 关联 input |
| `value: boolean \| 'indeterminate'` | `value`（+ `defaultValue`） | 受控；省略 `value` 时按非受控（Vue 增补） |
| `onChange(checked, e)` | `onChange` prop + `change` 事件 | `emit('change', checked, e)`；Vue 的 emit 会调用 vnode props 的 `onChange` |
| — | `update:value` 事件 | 支持 `v-model:value` |
| `isDisabled` / `isReadOnly` / `isRequired` / `isOptional` | 同名同类型 | 禁用用 `aria-disabled` + `form=""`（从不写原生 `disabled`） |
| `description` / `disabledMessage` / `status` / `width` / `size` / `htmlName` | 同名同类型 | `status.message` → 下方 `FieldStatus`（detached） |
| `onFocus` / `onBlur` | 同名 prop | 同时支持 attrs `@focus` / `@blur` |
| `changeAction(checked, e)` | 同名 | pending 期间 `aria-busy` + Spinner，阻塞重复激活 |
| `id` | `id` | 不传则 `useId()` |
| `labelIcon` | 同名 | 交给 FieldLabel 渲染 |
| `xstyle` | `xstyle`（普通 CSS 对象/数组） | 合并进根元素内联样式（ADR-5） |
| `className` / `style` | `className` / `style` | 官方同样落在根元素 |
| `ref` | 组件 `ref` → `el` | `defineExpose({el, focus, blur})`（官方 ref 转发到 `<input>`） |
| 其它原生 props / 事件 | attrs 透传 | **全部落在内部 `<input>`**（与官方 `...rest` 位置一致）；禁用时除 focus/blur 外的 `on*` 撤下 |

## DOM 契约

```html
<div class="astryx-checkbox-input" data-size="md">
  <div data-astryx-pressable>
    <div data-astryx-press-box>
      <input type="checkbox" id style="--…:translate(-50%, -50%)" />
      <!-- 由 components/Indicator 渲染（官方 useIndicator('checkbox')） -->
      <span aria-hidden="true" class="astryx-checkbox-indicator" data-size data-checked>…</span>
    </div>
    <div><label for class="astryx-field-label astryx-checkbox-label">Accept terms</label></div>
  </div>
  <!-- status.message → FieldStatus[data-type][data-variant=detached] -->
</div>
```

- 不确定态是**客户端 DOM 属性**（`el.indeterminate`），官方不写 `aria-checked`；本组件同。
- 禁用：`aria-disabled="true"` + `form=""`、不输出 `name`、撤下 press 标记；input 仍可聚焦。
- 只读：`readonly` + `aria-readonly="true"`。
- 必填：`required` + `aria-required="true"`；`aria-invalid` = error→`"true"` / 必填无错→`"false"`。
- `width`：动态类 + 内联 `--astryx-checkbox-input-width`（镜像官方 StyleX 编译形态）。
- 指示器：默认 checkbox visual（方盒 chrome + 勾/横杠、`data-checked`/`data-disabled`、
  hover 染色）由 `components/Indicator` 提供；宿主只负责行内位置、焦点环与
  `data-astryx-indicator-scope` hover 通道。
- `aria-describedby` 顺序：调用方 → 描述 → 状态消息 → 禁用原因。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 替换时机 |
| --- | --- | --- |
| `FieldLabel` | 复用（无偏差） | 使用 `components/Field` 的公开 `FieldLabel`（标签/描述/必填可选/隐藏） |
| Indicator 接入（已落地） | **复用（无偏差）** | 官方 `useIndicator('checkbox')` → Vue 版同款；默认 visual/`data-*` 归 `components/Indicator`，loading Spinner 作为 children 传入 |
| `indicatorScope` hover 通道 | Vue 映射（SSR 内部类 + 客户端镜像） | 官方 marker 是 StyleX 类；Vue 用内部类 `astryx-indicator__scope` 作 SSR 等价物，同时保留挂载后的 `data-astryx-indicator-scope` 镜像以兼容既有运行时/测试，Indicator CSS 两者都读。见 parity 报告 |
| 触摸按压状态机 / 命中带 insets | 已接线 | 最近拥有控件盒的表面由共享控制器绘制，并锁定触摸期间的文字选择。长按结束时优先使用浏览器点击，必要时补发原生点击并防重。 |
| `disabledMessage` 的 Tooltip | ✅ 已接线（2026-11-25） | 复用 `components/Tooltip`：SSR/水合首帧 VisuallyHidden 承载 id，水合后 Tooltip 内容 span 承载；hover/focus 挂整行 |
| `labelIcon` 渲染 | 透传 FieldLabel（fixtures 未覆盖） | FieldLabel 的 Icon 解析面 |
| `content: ''` ⚠️ / `width` ⚠️ | 工具级 | 见 parity 文档（引号归一化 / ADR-4 动态值） |

## 示例

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';

const accepted = ref(false);
const all = ref<'indeterminate' | boolean>('indeterminate');
</script>

<template>
  <CheckboxInput label="Accept terms" :value="accepted" @update:value="accepted = $event" />
  <CheckboxInput
    label="Select all"
    :value="all"
    description="Applies to every row below"
    @update:value="all = $event" />
  <CheckboxInput label="Required" :value="false" is-required />
  <CheckboxInput
    label="Managed"
    :value="false"
    is-disabled
    disabled-message="Managed by your administrator" />
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/CheckboxInput       # 19 passed
node scripts/parity/parity-dom.mjs CheckboxInput                              # fixtures 19/19 ✅
node scripts/parity/parity-css.mjs CheckboxInput                              # 0 ❌（2 ⚠️ 见文档）
```
