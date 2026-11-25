# Collapsible Group

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Container / Collapsible · 官方源码 `Collapsible`（1160 行）

Coordinates multiple Collapsible instances so only one (single mode) or any number (multiple mode) can be open at a time. Renders no wrapper DOM element unless dividers are enabled.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `type` | `'single' \| 'multiple'` |  | `'single'` | Whether one or many items can be open simultaneously. |
| `defaultValue` | `string \| string[]` |  | `` | Default open item(s) for uncontrolled usage. Use a string for single mode and an array for multiple mode. |
| `value` | `string \| string[]` |  | `` | Controlled open item(s). |
| `onChange` | `(value: string \| string[]) => void` |  | `` | Callback invoked when the set of open items changes. |
| `hasDividers` | `boolean` |  | `false` | Whether to draw hairline dividers between the group's items. When set, the group renders a wrapper div and items default to 'balanced' density. Pair with bare Collapsible children; Card-wrapped items provide their own separation. |
| `density` | `'compact' \| 'balanced' \| 'spacious'` |  | `` | Row density controlling trigger and content block padding on the group's items. Defaults to 'balanced' when dividers are shown; otherwise items keep their default unpadded look. |
| `chevronPosition` | `'start' \| 'end'` |  | `'end'` | Logical position shared by the group's direct Collapsible items. `end` is the default trailing indicator; `start` is a leading disclosure arrow that points inward when collapsed (mirrored under RTL) and down when expanded. An individual Collapsible can still override it. |
| `children` | `ReactNode` | ✅ | `` | Collapsible instances to coordinate. |
| `ref` | `React.Ref<HTMLElement>` |  | `` | Ref forwarded to the group wrapper when hasDividers renders one. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for the group wrapper when hasDividers renders one. Must be a stylex.create() value. |
| `className` | `string` |  | `` | CSS class name for the group wrapper when hasDividers renders one. Prefer xstyle for styling. |
| `style` | `CSSProperties` |  | `` | Inline styles for the group wrapper when hasDividers renders one. Prefer xstyle for StyleX-optimized styling. |
| `data-testid` | `string` |  | `` | Test selector forwarded to the group wrapper when hasDividers renders one. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# CollapsibleGroup 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Collapsible/CollapsibleGroup.tsx`（287 行）
  + `CollapsibleGroupContext.tsx` + `index.ts`
- Vue 实现：`packages/core/src/components/Collapsible/CollapsibleGroup.vue` +
  `Collapsible.types.ts` + `CollapsibleGroupContext.ts`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**
- 覆盖：fixtures 9 条；默认无 wrapper、multiple、受控 value、hasDividers（默认 balanced）、
  hasDividers + compact/spacious、无 dividers + 显式 density、className/data-testid、
  chevronPosition=start；单测 10 例覆盖 single/multiple 协调、onChange 载荷、受控 value、
  wrapper/data-density、item 行 chrome、chevronPosition 优先级、xstyle/class 落点
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs CollapsibleGroup` → fixtures ✅ 9 / ❌ 0
  - `node scripts/parity/parity-css.mjs Collapsible` → `wrapper` key ✅（官方 spec 以
    Collapsible 目录聚合；`keys 20 · ✅ 20 · ❌ 0`）
  - `node_modules/.bin/vitest run packages/core/src/components/Collapsible` → 23/23 ✅

## DOM / 主题契约一致性

- **默认不渲染 wrapper DOM**（官方文档化契约）：`{children}` 直出；此时 `ref` /
  `xstyle` / `className` / `style` 不生效（官方同款）。
- `hasDividers` 时渲染 wrapper：`div.astryx-collapsible-group[data-density]`
  - wrapper 样式只有 `display:flex; flex-direction:column`；
  - `data-density` = `density ?? 'balanced'`（只要 hasDividers 就输出）；
  - wrapper 才接收调用方 class / style / xstyle / data-*。
- 协调语义：
  - `single`（默认）：打开一项关闭其它；再点已开项 → 全关；
  - `multiple`：各自独立切换；
  - `onChange` 载荷与官方一致：single → `string`（空态 `''`），multiple → `string[]`；
    Vue 同时 `emit('change', payload)`。
- 受控 `value`（提供即受控）：group 不写内部 state，只通知；非受控用 `defaultValue`
  初始化内部 state。
- 呈现上下文（provide/inject）：
  - `CollapsibleGroupContext {isOpen, toggle}` —— 供 `useCollapsible` 消费；
  - `CollapsibleGroupPresentationContext {hasDividers, density, chevronPosition}` ——
    供每个 Collapsible 自己绘制行 chrome（StyleX 无子选择器，group 不能从外部加边框）；
  - Collapsible 在 content 子树重新 provide null（嵌套 collapsible 不继承行 chrome，
    与官方 `value={null}` 包裹一致）。

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| context 用普通 `provide/inject`（官方 layer-scoped context） | Layer-scoped context 的「跨 Layer 边界自动复位」机制未移植 | 同一组件树内行为一致；把 Collapsible 放进独立 Layer 门户时不会自动复位行 chrome（罕见组合） |
| 呈现上下文用 getter 对象而非每次渲染新建对象 | Vue `provide` 不自动解包 ref；用 getter 保持响应式 | 行为等价（group props 变化时 item 反映新 density/chevronPosition） |
| fixtures 只能渲染原生标签 | parity harness 的 slots schema 不支持组件树 | group chrome（data-divided / item data-density / chevronPosition）由 CollapsibleGroup.test.ts 挂载用例覆盖，SSR 结构由 fixtures 覆盖 |

## 未覆盖 / 后续

1. group 内嵌套 group、group + Card 包装（官方推荐组合）未纳入 fixtures/test（需要真实
   组件树；由后续集成测试/playground 覆盖）。
2. layer-scoped context 的跨 Layer 复位（见上表）。
3. `hasDividers` 的 `:first-child` 抑制依赖 wrapper 作为直接父级；若调用方把 wrapper 放进
   其他结构（如 `<VStack>` 里再包一层），官方同样失效（`:first-child` 语义），无额外偏差。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。