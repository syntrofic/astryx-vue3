# Indicator（内部件：装饰性状态视觉）

> **内部组件，不承诺公开 API。** 它服务 `packages/core/src/components/*` 的兄弟组件，
> 不经 `packages/core/src/index.ts` 导出（包入口由 Lead 维护，内部件不进公开面）。
> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Indicator/)
> `Indicator/`（CheckboxIndicator.tsx 264 行 + CheckIndicator.tsx 176 行 +
> RadioIndicator.tsx 223 行 + types.ts / indicatorRegistry.ts / themeIndicators.ts /
> useIndicator.ts / useThemeIndicator.ts / indicator.markers.stylex.ts + `Indicator.doc.mjs`）。
> 一致性报告：[docs/parity/Indicator.md](../../../../../docs/parity/Indicator.md)。

Indicator 是 CheckboxInput / CheckboxList / RadioList / DropdownMenu / TreeList / Spinner
里**各自内联复刻的「默认指示器」的共同上游**。它们现在是四份互不相同的 DOM 字符串 +
四份 `<style>`；本组件把官方默认 visual 逐行移植成一处，兄弟组件接入后即可删除内联副本
（接入指引见下）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Indicator.vue` | **统一 seam**：按 `type` 分发（`checkbox` / `dash` / `check` / `radio` / `arrow`） |
| `CheckboxIndicator.vue` | 官方形状 1：方盒 chrome + 勾 / 不确定横杠（逐行移植） |
| `CheckIndicator.vue` | 官方形状 2：只有勾；未选中不画（逐行移植） |
| `RadioIndicator.vue` | 官方形状 3：圆圈 chrome + 实心点（逐行移植） |
| `Indicator.types.ts` | 家族/状态/尺寸/注册表类型 + 三个组件 props + 统一 seam props |
| `indicatorRegistry.ts` | `defaultIndicators` / `getIndicator` / `useIndicator` / `getThemeIndicators` / `useThemeIndicator` |
| `indicatorScope.ts` | 宿主 → indicator 的交互态标记（官方 `indicatorScope` 的 Vue 等价物） |
| `indicatorInternals.ts` | 官方 `isRenderable()` 的插槽等价物 + 样式合并小工具 |
| `Indicator.fixtures.ts` | 统一 seam fixtures（5 type / state 组合） |
| `CheckboxIndicator.fixtures.ts` / `CheckIndicator.fixtures.ts` / `RadioIndicator.fixtures.ts` | 与官方 React 版逐节点比较的 parity fixtures（12 / 8 / 9 条） |
| `Indicator.test.ts` | 41 个用例（SSR 结构 / data-* / 装饰性契约 / 注册表 / 接入 smoke） |
| `index.ts` | 目录内部公共面（barrel） |

## 为什么既有一组 SFC、又有统一入口

- 三个**官方形状的 SFC** 逐行对齐官方 DOM / `data-*` / 样式，`parity:dom` 直接与官方
  React 版逐节点比较（29 条 fixtures 全 ✅）；
- 兄弟组件的实际需求是「一处替换内联复刻」，一个 `type` 选择就够 —— 这才是
  `Indicator.vue` 的用途。官方把默认 visual 拆成三个组件、由名字注册表分发；Vue 版
  把两者都留下，且**统一入口只是分发器**，不产生额外 DOM 包裹（子组件根即最终元素）。

## 接入指引（给 CheckboxInput / CheckboxList / RadioList / DropdownMenu / TreeList / Spinner）

> 本波次**不修改**这些调用方（写入范围限制）。以下是逐组件的替换配方，供后续提交直接套用。

### 1. 通用：宿主给行打 scope 标记（替代内联的 `--scope` 类）

官方 indicator 的 hover/focus 染色来自 `stylex.when.ancestor(':hover', indicatorScope)`：
宿主把 marker 打在「hover 应该驱动 indicator 变色」的元素上，indicator 自己读它，
交互态因此留在 CSS、不必作为 prop 穿过组件树。Vue 版 marker 是私有 data 属性：

```vue
<script setup lang="ts">
import {indicatorScope} from '../Indicator';
</script>

<template>
  <!-- 只在启用时打标记：禁用控件因此没有 hover 反馈（官方同款） -->
  <div class="astryx-checkbox-input__row" v-bind="isDisabled ? {} : indicatorScope">
    <Indicator type="checkbox" :state="indicatorState" :size="size" :is-disabled="isDisabled">
      <!-- 有可渲染内容时替换状态标记（loading Spinner） -->
      <Spinner v-if="isBusy" size="sm" shade="inherit" />
    </Indicator>
  </div>
</template>
```

- **删除**调用方 `<style>` 里内联复刻的 `.astryx-checkbox-indicator*` / `.astryx-radio-indicator*`
  规则（含 `--checked` / `--disabled` 修饰类和 `:hover` 组合）：这些声明现在只存在于
  Indicator 目录，删掉后调用方的 parity:css 仍会因「共享样式模块」规则通过（或按组件
  实际情况登记）。
- 调用方原有的 `__row--scope` 类可以保留（内部类不承诺稳定，但删前确认没有其它规则依赖它）。

### 2. CheckboxInput

当前内联 DOM（`CheckboxInput.vue` 的 `__indicator-slot` 内）替换为：

```vue
<Indicator
  type="checkbox"
  :state="isIndeterminate ? 'indeterminate' : isChecked ? 'checked' : 'unchecked'"
  :size="size"
  :is-disabled="isDisabled">
  <Spinner v-if="isBusy" size="sm" shade="inherit" />
</Indicator>
```

- 焦点环仍由宿主画：`useIndicatorFocusRing` 的等价物（把 outline 内联到 indicator 元素）
  逻辑不动；indicator 根元素的 `border-radius` 决定环形状。
- 内联的 `.astryx-checkbox-input__indicator-slot` 继续保留（官方也有该容器）。

### 3. CheckboxList / DropdownMenuCheckboxItem / ContextMenuCheckboxItem（菜单装饰性标记）

当前 `MenuIndicator.vue` 的 `kind === 'checkbox'` 分支替换为：

```vue
<Indicator
  type="checkbox"
  :state="state === 'checked' || state === 'mixed' ? 'checked' : 'unchecked'"
  :size="size"
  :is-disabled="isDisabled"
  class="astryx-dropdown-menu-item__marker" />
```

- 菜单行**不**打 `indicatorScope`（官方：菜单行 hover 不染 indicator）；
  行内位置由 `__marker` 内部类承担，仍在调用方。

### 4. RadioList / DropdownMenuRadioItem

```vue
<Indicator type="radio" :state="isChecked ? 'checked' : 'unchecked'" :size="size" :is-disabled="isDisabled" />
```

- `RadioList.vue` 里内联的 `.astryx-radio-indicator*` 规则整段删除。

### 5. TreeList（开合箭头）

```vue
<Indicator type="arrow" :state="isExpanded ? 'expanded' : 'collapsed'" />
```

- 官方 `tree-disclosure` **没有内置实现**：没有主题条目时行自己画 chevron。Vue 版
  `type="arrow"` 就是这个「内置 chevron」（`chevronRight` + 展开时内联 `rotate(90deg)`）。
- TreeList 自己的 `.astryx-tree-list-chevron*` / `__chevron-icon` 规则（含 RTL 镜像、
  `--spacing-4` 钉盒、过渡）**暂不迁移**：它们属于 TreeList 的行布局，不是 indicator
  的默认 visual；迁移时把旋转/盒尺寸留在 TreeList，只把 glyph 换成 `<Indicator type="arrow">`。
- 主题替换路径：`useThemeIndicator('tree-disclosure')`（宿主优先读它，有则渲染主题组件、
  不旋转）。

### 6. Spinner（主题 spinner）

```ts
const ThemeSpinner = useThemeIndicator('spinner'); // 可能为 undefined
```

- 官方：没有主题条目时 Spinner 画自己的环；Vue 版 `Spinner.vue` 目前保留了
  `.astryx-spinner__theme-spinner` 规则但未接 hook（登记偏差）。接入后按
  `ThemeSpinner ? <ThemeSpinner/> : 自带环` 渲染。

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `CheckboxIndicator` / `CheckIndicator` / `RadioIndicator` | 同名 SFC | 官方三个默认 visual，逐行移植 |
| 官方 `IndicatorProps<F>`：`state`（必填）/ `size`（默认 md）/ `isDisabled`（默认 false）/ `children` / `xstyle` / `className` / `style` | `IndicatorStateProps<F>`：同名 props；`children` → 默认插槽；`className`/`style` 走 attrs；`xstyle` 显式 prop | `state` 在统一入口可选（默认 `unchecked`），在三个官方形状里必填 |
| `state` 的家族约束（`singleSelection` / `multiSelection` / `activity` / `disclosure`） | `IndicatorFamilyMap` + `IndicatorState<F>` | checkbox 允许 `indeterminate`；radio/check 只有两态 |
| `ref` 转发到 indicator 根元素 | 组件实例 `$el`（无需 defineExpose） | CheckIndicator 未选中时无根元素（与官方 null 一致） |
| `children` 替换判定用 `isRenderable(children)` | `hasRenderableSlot(slots)` | 排除 null/boolean/空串/注释/空文本；**不**用「插槽是否存在」 |
| 三个组件都渲染 `aria-hidden="true"`（在 `{...rest}` 之后） | 同 | 调用方无法把装饰性元素解除隐藏 |
| 官方无统一入口 | `Indicator`（`type`）+ `IndicatorType` | Vue 版增补，见 README 顶部说明 |
| `indicatorScope`（StyleX marker 对象） | `indicatorScope`（`data-astryx-indicator-scope` 属性对象）+ `INDICATOR_SCOPE_ATTRIBUTE` | 宿主 `v-bind="indicatorScope"`；CSS 侧按字面量匹配 |
| `defaultIndicators` / `getIndicator` / `useIndicator` / `useThemeIndicator` | 同名导出 | `use*` 只能在 `setup()` 调用 |
| `Indicator.doc.mjs` 的 5 个主题 target | `astryx-checkbox-indicator` / `-check` / `-dash`、`astryx-radio-indicator` / `-dot` | 类名 + data-* 逐字符对齐官方 `themeProps` |

### 统一 seam `Indicator` 的 type

| `type` | 状态空间 | 渲染 |
| --- | --- | --- |
| `check`（默认） | `unchecked` / `checked` | 官方 CheckIndicator：选中画勾，未选中**不画** |
| `checkbox` | `unchecked` / `checked` / `indeterminate` | 官方 CheckboxIndicator：方块 + 勾 / 横杠 |
| `dash` | 忽略传入 state | `checkbox` 的不确定态快捷方式（方块 + 横杠） |
| `radio` | `unchecked` / `checked` | 官方 RadioIndicator：圆圈 + 实心点（两态都画） |
| `arrow` | `collapsed` / `expanded` | `chevronRight` 图标；`expanded` 内联 `rotate(90deg)` |

## DOM / data-* 契约（与官方逐字符）

```html
<!-- checkbox，checked + sm -->
<span aria-hidden="true" data-size="sm" data-checked="checked" class="astryx-checkbox-indicator">
  <svg class="astryx-checkbox-indicator-check" data-size="sm" viewBox="0 0 10 10">…</svg>
  <span class="astryx-checkbox-indicator-dash" data-size="sm"></span>
</span>

<!-- radio，unchecked（无 data-checked，无 dot） -->
<span aria-hidden="true" data-size="md" class="astryx-radio-indicator"></span>

<!-- check，checked（直接是 Icon 根） -->
<span aria-hidden="true" data-size="sm" data-color="accent" class="astryx-icon astryx-icon__wrapper">…</span>
```

- `data-checked` 只在 `checked` / `indeterminate` 时输出；`data-disabled` 只在禁用时输出
  （值都是字面量 `disabled`）；`data-size` 始终输出（默认 `md`）。
- checkbox/radio 的 hover 颜色来自宿主祖先 `[data-astryx-indicator-scope]:hover`，
  只在宿主启用时生效；禁用状态下 hover 用同一令牌「覆盖回不变化」。
- 明确**不**输出：`role`、`aria-disabled`、原生 `disabled`、`tabindex`（装饰性契约）。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

1. **`defineTheme({indicators})` 未生效**：Vue 版主题引擎（`theme/defineTheme.ts`，Lead 维护）
   本波次裁剪了 `indicators` 字段（传入即抛错），`DefinedTheme` 类型上也没有该字段。
   `getIndicator` / `useIndicator` 按官方形状从主题对象**结构读取** `indicators`，
   主题引擎补齐后即自动可用；当前实际运行只会走内置默认。
2. **`arrow` 不是官方组件**：官方 `tree-disclosure` 无内置实现，TreeList 行自己画
   chevron。统一 seam 提供一个等价 glyph；TreeList 的旋转/RTL/钉盒样式仍在 TreeList，
   迁移时收敛。
3. **`dash` 不是官方组件**：官方横杠是不确定态的一部分（`CheckboxIndicator` 内部元素）；
   统一 seam 用「checkbox + indeterminate」表达，保证视觉与声明面都不新增。
4. **无 `spinner` / `tree-disclosure` 内置**：与官方一致（这两个名字只有主题能提供）。
5. **统一 entry 无 L2 parity**：官方没有名为 `Indicator` 的导出，`parity:dom`
   对 `Indicator.fixtures.ts` 记 n/a；逐节点对齐由三个官方形状的 fixtures 承担。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Indicator   # 41/41 ✅
node scripts/parity/parity-dom.mjs CheckboxIndicator CheckIndicator RadioIndicator
# → fixtures ✅ 29 / ❌ 0（Indicator 统一入口记 n/a：官方无该导出）
node scripts/parity/parity-css.mjs Indicator                          # keys 28 · ✅ 28 · ⚠️ 0 · ❌ 0
node scripts/audit-contract.mjs                                      # 6 件套 ✅
```
