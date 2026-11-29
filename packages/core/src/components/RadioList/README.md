# RadioList / RadioListItem（单选组）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/RadioList/)
> `src/RadioList/RadioList.tsx`（519 行）、`RadioListItem.tsx`（440 行）、`RadioListReasonContext.ts`、
> `index.ts`、`RadioList.doc.mjs` / `RadioListItem.doc.mjs`。
> 一致性报告：[docs/parity/RadioList.md](../../../../../docs/parity/RadioList.md) ·
> [docs/parity/RadioListItem.md](../../../../../docs/parity/RadioListItem.md)。

单选组：`RadioList` 提供 `Field` 等价外壳 + `role="radiogroup"`，`RadioListItem` 组合
`Item`（官方直接组合 Item）构成选项行。

## 文件

| 文件 | 内容 |
| --- | --- |
| `RadioList.vue` | 组：`Field` 外壳 + radiogroup + 键盘 Tab 修正 + `@layer astryx-base` 样式（radiogroup + RadioListItem 的组件级声明；指示器 visual 已移入 `components/Indicator`） |
| `RadioListItem.vue` | 项：组合 `Item` → `astryx-item astryx-radio-list-item` 行 + 原生 radio + indicator；行布局/委托交互不再内联 |
| `RadioListContext.ts` | `RadioListContext` / `RadioListReasonContext`（InjectionKey）+ provide/use 助手 |
| `RadioList.types.ts` | `RadioListProps` / `RadioListItemProps` / `RadioListSize` / `RadioListContextValue` 等 |
| `RadioList.fixtures.ts` | parity:dom 输入，14 条（组级；item 无 fixtures，见 parity 文档原因） |
| `RadioList.test.ts` | 21 用例：组结构 / 变体 / aria / 键盘 Tab 修正 / 行点击 / v-model / item（含 Item 组合结构、Indicator 渲染与 indicatorScope 标记断言） |
| `index.ts` / `README.md` | 导出集合与本文件 |

## 默认值（与官方逐条一致）

`isLabelHidden=false`、`orientation='vertical'`、`isDisabled=false`、`isRequired=false`、
`isOptional=false`、`size='md'`；`value` 官方必填（Vue 省略时非受控 `defaultValue=''`）。

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `RadioList.label` / `description` / `isLabelHidden` / `isDisabled` / `isRequired` / `isOptional` | 同名 | `required/optional` 标记与 `aria-*` 逐项对齐 |
| `value: string` / `onChange(value)` | `value`（+ `defaultValue`）/ `onChange` prop + `change` 事件 | `v-model:value` |
| `orientation` / `size` / `htmlName` | 同名 | `data-orientation` / `data-size`；`htmlName` 为组 name |
| `status` / `width` / `labelTooltip` | 同名 | `status.message` → `FieldStatus`（detached） |
| `containerXstyle` / `containerClassName` / `containerStyle` | 同名 | 字段容器（`xstyle` 接受普通 CSS 对象） |
| `controlXstyle` / `controlClassName` / `controlStyle` | 同名 | radiogroup 容器 |
| `ref` | `el` / `focus` / `blur` | 官方 ref 转发到 radiogroup 元素 |
| `RadioListItem.label` / `aria-label` / `value` / `description` / `isDisabled` / `startContent` / `endContent` / `align` | 同名（`ariaLabel`） | 标签可用 `label` 或默认插槽。富内容还可用 `description`、`start-content`、`end-content` 插槽 |
| `xstyle` / `className` / `style` | 同名 | 组根 / 行根 |
| `ref`（item） | `el` | 行根元素 |

## DOM 契约

```html
<div class="astryx-field">
  <span id="label-id" class="astryx-field-label">Notification preference</span>
  <div role="radiogroup" aria-labelledby="label-id" class="astryx-radio-list"
       data-orientation="vertical" data-size="md">…</div>
</div>
```

- 组标签是 `<span>`（不是 `<label>`：`<label>` 只能命名单个控件）；`aria-labelledby` 指向它。
- `RadioListItem` 行根：`astryx-item astryx-radio-list-item`，
  `data-density/data-align/data-size/data-selected/data-disabled`、`data-pressable-container`、
  `aria-disabled`；radio 带组 name、value、checked、`aria-labelledby`（可见标签）/`aria-label`、
  `aria-describedby`、`aria-invalid`；indicator 为 `astryx-radio-indicator[data-size][data-checked]`
  + 选中时 `astryx-radio-indicator-dot`（由 `components/Indicator` 渲染，官方 `useIndicator('radio')`）。
- 行点击委托给 radio（行内唯一 tab stop）；方向键/空格由原生 radio 同 name 组提供。

## 键盘行为（结论）

官方**不用 roving tabindex**：依赖原生 radio 组的浏览器行为，只补两处 Tab 确定性修正
（无选中组的 forward/backward 入口归一；Tab 离开整组时临时撤下兄弟 radio 的 tabindex）。
Vue 版逐条移植（`@focusin` 对应 React 合成 `onFocus` 冒泡语义），细节见 parity 文档。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 替换时机 |
| --- | --- | --- |
| `Field` | 复用（无偏差） | 使用 `components/Field` 的公开 `Field`（标签/描述/状态/宽度） |
| Indicator 接入（已落地） | **复用（无偏差）** | 官方 `useIndicator('radio')` → Vue 版同款；默认 radio visual 与主题 `indicators` 定制面归 `components/Indicator` |
| `indicatorScope` hover 通道 | Vue 映射（SSR 内部类 + 客户端镜像） | 官方 marker 是 StyleX 类；Vue 用内部类 `astryx-indicator__scope` 作 SSR 等价物，同时保留挂载后的 `data-astryx-indicator-scope` 镜像以兼容既有运行时/测试，Indicator CSS 两者都读。见 parity 报告 |
| `Item` 行布局（RadioListItem） | **复用（无偏差）** | 官方直接组合 `Item`；Vue 版同样组合（行 DOM/委托交互与官方 SSR 一致）。`interactiveEl` 用稳定「活元素句柄」Proxy 以在首渲染即进入委托模式（Vue API 映射） |
| `RadioListContext` 的 Layer 边界重置 | **依赖阻塞（Layer）** | 当前为普通注入（默认 null）；前置条件：Layer 提供 surface 级复位钩子 + `composables/createLayerScopedContext`（见 parity 报告） |
| 禁用原因 Tooltip | **已清（真实 Tooltip）** | `components/Tooltip` sibling 模式（placement=above、focusTrigger=always）；reason id 同时连到组与每个 radio；fixtures `disabled-message` 覆盖 |
| 焦点环（`useIndicatorFocusRing`） | **已清** | 新增 `composables/useIndicatorFocusRing.ts`，RadioListItem 在圆圈容器接线（`:focus-visible` 时把共享焦点环内联到指示器自身元素） |
| 触摸命中带（`useTouchHitArea`） | **已清** | 共享 `useHitAreaWatch` 量测 insets；行根 `--hit-area` 修饰类携带 coarse-only `::after` 带（禁用项跳过） |
| collection 模式 | 核实不存在 | 官方 `RadioList` 无 collection 模式（与 `CheckboxList` 不同）；任务清单该条经官方源码核实无需实现 |
| `RadioListItem` 无 parity fixtures | 工具限制 | 官方组件脱离 context 抛错，harness 无法注入 React context；见 parity 文档 |

## 示例

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';

const plan = ref('pro');
</script>

<template>
  <RadioList label="Plan" :value="plan" @update:value="plan = $event">
    <RadioListItem label="Free" value="free" description="Up to 3 projects" />
    <RadioListItem label="Pro" value="pro" description="Unlimited projects" />
    <RadioListItem label="Enterprise" value="ent" is-disabled />
  </RadioList>

  <RadioList label="Inline" orientation="horizontal" size="sm" :value="plan">
    <RadioListItem label="A" value="a" />
    <RadioListItem label="B" value="b" />
  </RadioList>
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/RadioList   # 19 passed
node scripts/parity/parity-dom.mjs RadioList                          # fixtures 14/14 ✅
node scripts/parity/parity-css.mjs RadioList                          # keys 12 · ✅ 12 · 0 ❌
```
