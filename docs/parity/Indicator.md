# Indicator 一致性报告

**0.7.23 复核**　未选中复选框和单选框采用 `--color-border-control`，悬停混色也取自该令牌。启用的宿主行复用 `indicatorScopeClass`。CheckboxIndicator 的 12 组和 RadioIndicator 的 9 组中性浅色首屏逐像素对照均无差异。

- 官方来源：`packages/core/src/Indicator/`（CheckboxIndicator.tsx 264 行 +
  CheckIndicator.tsx 176 行 + RadioIndicator.tsx 223 行 + types.ts 213 行 +
  indicatorRegistry.ts 104 行 + themeIndicators.ts 29 行 + useIndicator.ts 39 行 +
  useThemeIndicator.ts 24 行 + indicator.markers.stylex.ts 19 行）+ `Indicator.doc.mjs`
- Vue 实现：`packages/core/src/components/Indicator/`（**内部件，不承诺公开 API**；
  不经包入口导出）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**（装饰性契约、children 替换、状态 → data-* 逐字符对齐）；
  统一 seam `Indicator.vue` 是 Vue 版增补，官方无同名组件（L2 记 n/a，见下）
- 覆盖：`CheckboxIndicator.fixtures.ts` 12 条 + `CheckIndicator.fixtures.ts` 8 条 +
  `RadioIndicator.fixtures.ts` 9 条 + `Indicator.fixtures.ts` 13 条（统一入口）
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs CheckboxIndicator CheckIndicator RadioIndicator Indicator`
    → fixtures ✅ 29 / ❌ 0；组件 3/4（`Indicator` 统一入口按 n/a 跳过：官方无该导出）
  - `node scripts/parity/parity-css.mjs Indicator` → keys 28 · ✅ 28 · ⚠️ 0 · ❌ 0 · 多余属性 0
  - `node_modules/.bin/vitest run packages/core/src/components/Indicator` → 41/41 ✅
  - `node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json` → Indicator 目录 0 error

## 组件关系

官方把「默认状态视觉」拆成三个组件（`CheckboxIndicator` / `CheckIndicator` /
`RadioIndicator`），由名字注册表（`defaultIndicators`）分发，主题可按名字整体替换。
Vue 版：

1. 三个官方形状的 SFC **逐行移植**，DOM/样式/`data-*` 与官方一致 → L2/L3 可逐项验收；
2. `Indicator.vue` 是**统一入口**（`type: checkbox | dash | check | radio | arrow`），
   供 CheckboxInput / CheckboxList / RadioList / DropdownMenu / TreeList 把各自的
   「内联复刻默认指示器」替换成一处实现（接入指引见组件 README）。它只是分发器：
   子组件根元素就是最终 DOM，不增加包裹层。

## DOM 一致性（三个官方组件，parity:dom 逐节点）

```html
<!-- CheckboxIndicator，state=checked size=sm -->
<span aria-hidden="true" data-size="sm" data-checked="checked" class="astryx-checkbox-indicator">
  <svg class="astryx-checkbox-indicator-check" data-size="sm" viewBox="0 0 10 10">
    <path d="M8.5 2.5L4 7.5L1.5 5" stroke="currentColor" stroke-width="1.5" fill="none"
          stroke-linecap="round" stroke-linejoin="round"></path>
  </svg>
  <span class="astryx-checkbox-indicator-dash" data-size="sm"></span>
</span>

<!-- RadioIndicator，state=checked -->
<span aria-hidden="true" data-size="md" data-checked="checked" class="astryx-radio-indicator">
  <span class="astryx-radio-indicator-dot" data-size="md"></span>
</span>

<!-- CheckIndicator，state=checked（无自己的 chrome / target，根就是 Icon） -->
<span aria-hidden="true" data-size="sm" data-color="accent"
      class="astryx-icon astryx-icon__wrapper">…svg…</span>
```

- 属性顺序按官方语义：`{...rest}` → 自有 `aria-hidden="true"` → `themeProps` 的稳定类 +
  `data-*` → `className`/`style`。因此调用方传 `aria-hidden="false"` **不能**解除装饰性
  （测试用例锁定）。
- `data-*` 逐字符：`data-size` 始终输出（默认 `md`）；`data-checked` 仅 `checked` /
  `indeterminate`；`data-disabled` 仅禁用（值为 `disabled`）。`-check` / `-dash` /
  `-dot` 只带 `data-size`（官方 `themeProps('<target>', {size})`）。
- `children`（Vue 默认插槽）替换状态标记：checkbox/radio 保留 chrome，check 整段替换
  glyph；判定用 `isRenderable` 的插槽等价物（排除注释/空文本/空数组），因此
  `<template v-if="isBusy">` 非忙时不会误进 children 分支（官方 #4893 的同类事故）。
- CheckIndicator 未选中渲染 null → Vue 渲染注释占位（L2 归一化忽略），无元素输出。
- 焦点环不在这里画：官方由宿主 `useIndicatorFocusRing` 把 outline 内联到 indicator 元素，
  indicator 只提供根元素与 `border-radius`；Vue 版保持同一分工。

## 样式一致性（逐条照抄官方 `stylex.create`）

| 官方 key | Vue 选择器 | 要点 |
| --- | --- | --- |
| `CheckboxIndicator.styles.box` | `.astryx-checkbox-indicator` | border-width/style/radius-inner、transition（`--duration-fast` / `--ease-standard`，reduced-motion `0s`） |
| `boxSizeStyles.sm/md` | `[data-size='sm'/'md']` | 20×20 / 24×24 |
| `CheckboxIndicator.styles.unchecked` | `:not([data-checked])` | color accent；border `--color-border-control`；bg `--color-background-surface`；hover `color-mix(…, --color-tint-hover 20%/5%)` |
| `CheckboxIndicator.styles.checked` | `[data-checked='checked']`、`[data-checked='indeterminate']` | color on-accent；border/bg accent；hover 15% |
| `CheckboxIndicator.styles.disabled` | `[data-disabled='disabled']` | opacity 0.5；border `--color-border`（含 hover 覆盖） |
| `CheckboxIndicator.styles.disabledUnchecked` | `[data-disabled='disabled']:not([data-checked])` | bg `--color-background-muted`（含 hover 覆盖） |
| `checkmark` / `checkmarkVisible` | `.astryx-checkbox-indicator-check` | display none→block；color on-accent；forced-colors `CanvasText` |
| `checkmarkSizeStyles.sm/md` | `[data-size]` | `calc((100% + 2 * var(--border-width)) * 12 / 20 \| 14 / 24)`（边框加回，保持占盒比例） |
| `indeterminateMark` / `…Visible` | `.astryx-checkbox-indicator-dash` | display none→block；bg on-accent；forced-colors `CanvasText`；radius-full |
| `indeterminateSizeStyles.sm/md` | `[data-size]` | `calc((100% + 2 * var(--border-width)) / 2)` × 2px |
| `RadioIndicator.styles.circle` | `.astryx-radio-indicator` | 同 box，但 `border-radius: 50%`（官方刻意忽略 --radius-full） |
| `circleSizeStyles.sm/md` | `[data-size]` | 20×20 / 24×24 |
| `RadioIndicator.styles.unchecked/checked/disabled/disabledUnchecked` | 同 checkbox 语义 | radio 无 partial；checked 才输出 `data-checked` |
| `dot` / `dotSizeStyles.sm/md` | `.astryx-radio-indicator-dot[data-size]` | 50% 圆；`calc(… * 8 / 20 \| 10 / 24)` + `@supports round(…, 1px)` 渐进增强；forced-colors `CanvasText` |
| `CheckIndicator.styles.slot` | `.astryx-indicator__check-slot`（内部类） | inline-flex 1rem×1rem（children 分支） |
| `CheckIndicator.styles.enabled/disabled` | `.astryx-indicator--check-enabled/disabled`（内部类） | color accent / `--color-icon-disabled`（children 分支；glyph 分支由 Icon 的 data-color 承担） |

- 全部颜色/尺寸/圆角/动效均走 `var(--token)`；唯一硬编码是官方也硬编码的 `20px/24px`、
  `2px`、`50%`、`1rem`（Icon `sm` 盒）。
- hover 规则镜像官方 `stylex.when.ancestor(':hover', indicatorScope)`：Vue 版用私有
  `data-astryx-indicator-scope` 祖先标记（`indicatorScope.ts`），宿主只在启用时打标记。
- reduced-motion：`transition-duration: 0s`；forced-colors：勾/横杠/点用 `CanvasText`。

## 行为一致性

| 官方行为 | Vue 版 | 证据 |
| --- | --- | --- |
| 装饰性：`aria-hidden` 在 rest 之后，无 role/focus/keyboard | 同（Vue attrs 透传无法类型拦截，用属性顺序保证） | 测试「aria-hidden 不能被调用方取消」 |
| checkbox 每个状态都画（空盒也是画） | 同 | 12 条 fixtures（unchecked/checked/indeterminate × size/disabled） |
| check 未选中不画；children 优先于 state | 同 | fixtures `children-wins-over-unchecked` |
| radio 两态都画；非 unchecked 读作选中 | 同 | 测试「radio 无 partial」 |
| `children` 用 `isRenderable`（排除 false/''/null，浅检查） | `hasRenderableSlot`（排除注释/空文本/空数组） | 测试 + L2 children fixtures |
| `themeProps` 的 data-* 契约 | 逐字符一致 | L2 29/29 |
| 按名字解析 + 主题覆写（`defineTheme({indicators})`） | `defaultIndicators/getIndicator/useIndicator/getThemeIndicators/useThemeIndicator` | 注册表单测；主题引擎侧见偏差 1 |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| `defineTheme({indicators})` 不能生效 | Vue 版主题引擎（`theme/defineTheme.ts`，Lead 维护）本波次裁剪了 `indicators` 字段（传入抛错），`DefinedTheme` 无该字段；官方主题资产里的 indicator 覆写无承载 | 注册表 seam 已按官方形状实现并单测（结构读取 `theme.indicators`）；主题引擎补齐后自动可用。**不影响 DOM/样式一致性** |
| `spinner` / `tree-disclosure` 无内置实现 | 与官方一致（这两个名字只有主题能提供） | `getIndicator` 对它们返回 `undefined`，宿主自己画（Spinner/TreeList 现状） |
| 统一入口 `Indicator.vue` 无 L2 | 官方没有名为 `Indicator` 的组件导出 | `parity:dom Indicator` 记 n/a；官方三个形状各自有 L2（29/29） |
| `arrow` / `dash` 是统一入口增补 | 官方未把它们做成组件（tree-disclosure 无内置；dash 是 checkbox 内部元素） | 只服务兄弟组件接入；不新增官方声明面（无额外 CSS） |
| 内部类 `astryx-indicator__check-slot` / `--check-enabled/disabled` | ADR-1（Vue 无法复用 StyleX 原子类） | 不承诺稳定；仅 children 分支使用 |
| 根元素 ref 语义 | 官方 `ref` 转发到根元素；Vue 用组件实例 `$el` | CheckIndicator 未选中时无根元素（官方 null 同理） |

## 未覆盖 / 后续

1. **接入迁移**：本波次按任务约束**不修改** CheckboxInput / CheckboxList / RadioList /
   DropdownMenu / TreeList / Spinner 的调用方；它们仍保留内联复刻副本。替换配方见组件
   README「接入指引」。迁移后应删除这些目录里内联的 `.astryx-checkbox-indicator*` /
   `.astryx-radio-indicator*` 规则（它们目前是 parity:css 的声明面占位，见下一节）。
2. **声明面占位**：`Spinner.vue` 的 `.astryx-spinner__theme-spinner`、`RadioList.vue` /
   `CheckboxInput.vue` / `DropdownMenu/MenuIndicator.vue` 的内联 indicator 规则，在
   `useThemeIndicator` / 本组件接入前属于「官方声明有、宿主未渲染」的占位；接入后删除。
3. **`useIndicatorFocusRing`**：官方是独立 hook（`hooks/useIndicatorFocusRing.tsx`），
   本波次未移植到 `composables/`（不在写入范围）；宿主可继续用等价的内联 outline 实现，
   迁移时建议抽到 composables 统一。
4. **主题替换的运行时验证**：因偏差 1，主题覆写路径目前只有单测覆盖（结构读取），
   没有真实主题端到端验证；主题引擎支持 indicators 后补。

## L5 视觉回归（2026-11-25 收口）

- 三个官方形状的 L5 全部通过：`CheckboxIndicator` 12/12 ✅、
  `CheckIndicator` 8 条（6 ✅ + 2 ➖）、`RadioIndicator` 9/9 ✅，最大差异率 0.000%。
  （2 条 ➖ 是「未选中不渲染 DOM」等无盒子 case，两侧一致，属预期跳过。）
- 统一入口 `Indicator` 在 L5 也是合法 n/a（官方无同名组件导出）。此前 harness 把这类
  「无官方组件 / 无 fixtures」的组件显示成 `fixtures: undefined / ❌ 未通过`，本次已修正报告
  口径：记为组件级 `status: 'na'` → `➖ 跳过（n/a）`，摘要单列 skipped 名单，
  `report.json` 的 `summary.components.skipped` 与 `.failed` 分开，且不计入退出码。
- `components/Indicator` 源码本次**未改**：菜单 CheckboxItem 行的 4px 高度差根因不在
  indicator 尺寸令牌（`boxSizeStyles.md = 24×24` 与官方一致），而在菜单行 size padding
  的选择器作用域（见 `docs/parity/DropdownMenuCheckboxItem.md` 的 L5 修复记录）。

## 补记：hover 通道选择器改形（StyleX `when.ancestor` 编译同形）

- Radio/Checkbox indicator 的祖先 hover 规则从「后代选择器」
  （`.astryx-indicator__scope:hover .astryx-radio-indicator…`）改为 StyleX 编译输出的
  同形结构——祖先条件收进元素**自身复合选择器**的 `:where()`：
  `.astryx-radio-indicator:not([data-checked]):where(:is(.astryx-indicator__scope, [data-astryx-indicator-scope]):hover *)`。
- 浏览器行为不变：仍需悬停的 scope 祖先；`:where()` 零权重，特异性与官方原子类输出一致
  （`:not()` 计入与 `:where()` 不计入的相对关系与官方 `:not(#\#)` 填充同效）。
- 同时受理两种宿主标记：SSR 直挂的 `astryx-indicator__scope` 类与挂载后同步的
  `data-astryx-indicator-scope` 私有属性，宿主侧任一机制落地 hover 都生效。
- 动机：fixed oracle 提取（`declarations()`）把原子类 `:where(...)` 整壳剥掉、不按结构性
  祖先条件约束计入；Vue 侧 extraction 同步在 `conditionFromCompound` 对带组合器的
  `:is`/`:where` 体做同样处理（`dropStructural`），`stateSignature` 仍保留祖先态以维持
  级联分组。menu 行不携带 scope 标记是官方有意设计，未改动。
