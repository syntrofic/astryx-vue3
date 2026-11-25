# Collapsible

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Container / Collapsible · 官方源码 `Collapsible`（1160 行）

A primitive that makes any content collapsible: a trigger button toggles visibility of the content area, managing its own state or deferring to a parent CollapsibleGroup.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `trigger` | `ReactNode` | ✅ | `` | Content shown in the trigger area (always visible). |
| `children` | `ReactNode` |  | `` | Content that collapses and expands. |
| `defaultIsOpen` | `boolean` |  | `true` | Default open state for standalone uncontrolled usage. Ignored when value binds the item to a surrounding CollapsibleGroup. |
| `isOpen` | `boolean` |  | `` | Controlled open state for standalone usage. Ignored when value binds the item to a surrounding CollapsibleGroup. |
| `isDisabled` | `boolean` |  | `false` | Disable the item so its trigger can't be toggled (dimmed, aria-disabled, and out of the tab order). Doesn't collapse an already-open item. |
| `onOpenChange` | `(isOpen: boolean) => void` |  | `` | Callback invoked when standalone open state changes. A surrounding CollapsibleGroup owns grouped state and calls its onChange instead. |
| `chevronPosition` | `'start' \| 'end'` |  | `'end'` | Logical position of Collapsible's disclosure chevron. `end` (default) follows the label, pointing down when collapsed and up when expanded. `start` precedes the label, pointing inward toward content when collapsed (mirrored under RTL) and down when expanded. Inside a CollapsibleGroup this defaults to the group's chevronPosition. |
| `value` | `string` |  | `` | Identifier used for group coordination. When set inside a CollapsibleGroup, the group owns open state and its onChange is the notification callback. |
| `animatedLayout` | `AnimatedLayout` |  | `` | The handle from useAnimatedLayout({containerRef}). With it, opening and closing glides the content after this Collapsible, up to that container, on one shared motion role instead of jumping, and the revealed content and the chevron move on the same motion. Without it, the content after it takes its place at once. |
| `ref` | `React.Ref<HTMLDivElement>` |  | `` | Ref forwarded to the root collapsible element. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization. Must be a stylex.create() value. |
| `className` | `string` |  | `` | CSS class name for the root element. Prefer xstyle for styling. |
| `style` | `CSSProperties` |  | `` | Inline styles. Prefer xstyle for StyleX-optimized styling. |
| `data-testid` | `string` |  | `` | Test selector for automated testing frameworks. |

**关键词**：`accordion`、`collapse`、`expandable`、`disclosure`、`toggle`、`panel`、`foldable`、`expander`、`expand`

## Vue 用法

# Collapsible（折叠原语）· CollapsibleGroup（手风琴协调）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Collapsible/)
> `src/Collapsible/Collapsible.tsx`（614 行）、`CollapsibleGroup.tsx`（287 行）、
> `useCollapsible.ts`（140 行）、`CollapsibleGroupContext.tsx`、`index.ts`。
> 一致性报告：[docs/parity/Collapsible.md](../../../../../docs/parity/Collapsible.md) ·
> [docs/parity/CollapsibleGroup.md](../../../../../docs/parity/CollapsibleGroup.md)。

`Collapsible` 把任意内容藏在触发器按钮后面：管理 `aria-expanded` / `aria-controls`
连线、chevron 指示与开合状态；放进 `CollapsibleGroup` 即成为手风琴
（`single` 一次一项 / `multiple` 各自独立），`hasDividers` 时 group 渲染带
行分隔线的 wrapper。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Collapsible.vue` | SFC + `<style>`（官方 `stylex.create` + densityStyles + focus/press 组合逐条翻译） |
| `CollapsibleGroup.vue` | SFC + `<style>`（`wrapper` 一条；默认不渲染 DOM） |
| `Collapsible.types.ts` | `CollapsibleProps` / `CollapsibleGroupProps` / `CollapsibleConfig` / `useCollapsible` 类型 |
| `CollapsibleGroupContext.ts` | group 协调上下文 + 呈现（dividers/density/chevronPosition）上下文 |
| `useCollapsible.ts` | 公开 hook（group → 受控 → 非受控三种模式） |
| `Collapsible.fixtures.ts` | 12 条 parity fixtures |
| `CollapsibleGroup.fixtures.ts` | 9 条 parity fixtures |
| `Collapsible.test.ts` | 13 个用例（aria 连线、受控/非受控、禁用、chevron 方向、焦点归还、hook） |
| `CollapsibleGroup.test.ts` | 10 个用例（single/multiple、受控 value、wrapper/行 chrome、xstyle 落点） |
| `index.ts` | 导出组件、hook 与全部公共类型 |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `trigger: ReactNode`（必填） | `trigger` prop（`string \| number`）+ **`trigger` 插槽**（插槽优先） | 触发器内容 |
| `children?: ReactNode` | 默认插槽 | 折叠内容 |
| `defaultIsOpen?: boolean`（默认 true） | `defaultIsOpen` | 非受控初始状态；group 内被 `value` 接管 |
| `isOpen?: boolean` | `isOpen` | 受控状态（提供即受控） |
| `isDisabled?: boolean`（默认 false） | `isDisabled` | `aria-disabled` + `tabindex=-1` + 不绘制按压；**从不写原生 disabled** |
| `onOpenChange?: (isOpen) => void` | `onOpenChange` prop + **`@open-change`** | group 模式下由 group 的 `onChange` 通知 |
| `chevronPosition?: 'start' \| 'end'`（默认 'end'） | `chevronPosition` | group 的值作为默认，item 自身优先 |
| `value?: string` | `value` | group 内的 item 标识 |
| `animatedLayout?: AnimatedLayout` | `animatedLayout` | ✅ W10-A06 接线：`useAnimatedLayout({containerRef})` 的 handle 驱动内容尺寸变化的 FLIP glide + 内容现身/离场；不传时官方默认无动画 |
| `xstyle` | `xstyle` | 合并到根元素内联样式 |
| `className` / `style` / `data-*` / 原生事件 | attrs 透传 | 根元素 |

| 官方 `CollapsibleGroup` | Vue 版 | 说明 |
| --- | --- | --- |
| `type?: 'single' \| 'multiple'`（默认 'single'） | `type` | single 打开一项关闭其它 |
| `defaultValue?: string \| string[]` | `defaultValue` | 非受控初始值 |
| `value?: string \| string[]` | `value` | 受控值（提供即受控） |
| `onChange?: (value) => void` | `onChange` prop + **`@change`** | single 回传 string（空态 `''`），multiple 回传 `string[]` |
| `hasDividers?: boolean`（默认 false） | `hasDividers` | 为 true 才渲染 wrapper DOM |
| `density?: 'compact' \| 'balanced' \| 'spacious'` | `density` | hasDividers 时默认 'balanced' |
| `chevronPosition?: 'start' \| 'end'` | `chevronPosition` | 组内 item 的默认 chevron 位置 |
| `xstyle` / `className` / `style` | attrs / `xstyle` | **只在 hasDividers 的 wrapper 模式生效**（官方同款） |

公开 hook（对应官方 `useCollapsible` 导出）：

```ts
import {useCollapsible} from '@syntrofic/core/Collapsible';
const {isEnabled, isOpen, toggle} = useCollapsible({
  isCollapsible: {defaultIsOpen: false},
  value: 'section-1',
});
```

> Vue 差异：`isCollapsible` 额外接受 ref / getter（`MaybeRefOrGetter`），让父组件 props
> 变化仍然生效；传普通值（官方形态）行为完全一致。`isOpen` 是只读 `computed`。

## DOM / 主题契约

```html
<div class="astryx-collapsible" data-density="balanced" data-divided="divided">
  <button type="button" class="astryx-collapsible-trigger"
          aria-expanded="true" aria-controls="v-0"
          data-density="balanced" data-chevron-position="end" data-open="open"
          data-astryx-pressable="">
    <span class="astryx-collapsible__trigger-label">Details</span>
    <span aria-hidden="true" data-size="sm" data-color="secondary" class="astryx-icon …">…</span>
  </button>
  <div id="v-0" class="astryx-collapsible-content" data-density="balanced" data-open="open">
    <div>…children…</div>
  </div>
</div>
```

- 主题 target 类：`.astryx-collapsible`（states: `divided`，visualProps: `density`）、
  `.astryx-collapsible-trigger`（states: `open` / `disabled`，visualProps: `density` / `chevronPosition`）、
  `.astryx-collapsible-content`（states: `open`）、`.astryx-collapsible-group`（visualProps: `density`）；
- `aria-expanded` 始终输出（`"true"` / `"false"`）；`aria-controls` 指向始终渲染的 content id；
- 关闭态：内容节点仍渲染、由 CSS `display:none` 隐藏（官方 `contentHidden`；官方没有
  `hidden` 属性）；`data-open="open"` 只在打开时输出；
- 禁用：`aria-disabled="true"` + `tabindex="-1"` + `data-disabled="disabled"`，无
  `data-astryx-pressable`；
- chevron：end → `chevronDown`（closed 0° / open 180°）；start → `chevronRight`
  （closed 0° / open 90°，RTL 再 `scaleX(-1)`）；
- 行 chrome：`CollapsibleGroup hasDividers` 时每项自己画 `border-block-start`（`:first-child`
  抑制），group wrapper 只负责 `display:flex; flex-direction:column`。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

1. **`animatedLayout`（TEMP-PENDING）**：官方 `motion/animatedLayout` +
   `LayoutChangeSnapshot` 的布局高度动画手柄未移植。官方**不传该 handle 时本来就没有动画**
   （内容立即出现/消失），本实现保持一致；传入 handle 被接受但不产生动画。
2. **关闭时的焦点归还**：官方 `useFocusLeavingChange` 的完整序列（commit 前记录 + commit 后
   移动 + 模态修饰键判定）简化为「关闭前焦点在 content 内 → 关闭后移到 trigger」。非受控/受控
   关闭都会走同一路径。
3. **press 视觉**：官方 `interactionOverlayStyles.pressedBackgroundColor` 的完整按压模型
   （`--astryx-press-alpha` 强度、release 动画）→ Vue 版复用全库共享的 press 控制器
   （`usePressFeedback` + `data-astryx-press`），`--_press-paint` 变量与 `:active` 分支逐条翻译；
   release 曲线用主题的 duration token 由共享 CSS 表现（与 Button 同款简化）。
4. **group 呈现上下文**：官方 layer-scoped context → Vue `provide/inject`；Collapsible 在
   content 子树重新 provide null，使嵌套 collapsible 不继承行 chrome（trigger 子树与官方一致）。
5. **`data-testid`**：Vue 版不声明为 prop（Vue 会把 kebab prop camel 化），走 attrs 透传到
   根元素/wrapper。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Collapsible  # 23/23 ✅
node scripts/parity/parity-dom.mjs Collapsible                         # 12/12 ✅
node scripts/parity/parity-dom.mjs CollapsibleGroup                    # 9/9 ✅
node scripts/parity/parity-css.mjs Collapsible                         # keys 20 · ✅20 · ❌0
```

## 示例

```vue
<Collapsible trigger="Details" :default-is-open="true">
  <Text>Content</Text>
</Collapsible>

<CollapsibleGroup type="single" has-dividers default-value="general">
  <Collapsible trigger="General" value="general">…</Collapsible>
  <Collapsible trigger="Advanced" value="advanced">…</Collapsible>
</CollapsibleGroup>
```

## 一致性

# Collapsible 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Collapsible/Collapsible.tsx`（614 行）
  + `useCollapsible.ts`（140 行）+ `CollapsibleGroupContext.tsx` + `index.ts`
- Vue 实现：`packages/core/src/components/Collapsible/`（`Collapsible.vue` +
  `Collapsible.types.ts` + `CollapsibleGroupContext.ts` + `useCollapsible.ts`）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**（`animatedLayout` 布局动画已接线，见下）
- 覆盖：fixtures 12 条；默认（非受控默认开）、defaultIsOpen=false、受控 isOpen
  true/false、isDisabled、disabled+open、chevronPosition start/end × 开/合、
  无 children、数字 trigger、className/data-testid；单测 13 例覆盖 aria 连线、
  toggle/emit、受控、禁用、插槽优先、焦点归还、useCollapsible hook
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs Collapsible` → fixtures ✅ 12 / ❌ 0
  - `node scripts/parity/parity-css.mjs Collapsible` → keys 20 · ✅ 20 · ⚠️ 0 · ❌ 0
    （spec 含 CollapsibleGroup 的 `wrapper` key，同目录聚合比较）
  - `node_modules/.bin/vitest run packages/core/src/components/Collapsible` → 26/26 ✅
    （含 W10-A06 新增 `Collapsible.animatedLayout.test.ts` 3 例：关闭 FLIP + 留屏离场、
    打开 FLIP + 现身、不传 handle 无动画）

## DOM / 主题契约一致性（逐项）

| 契约 | 官方 | Vue 版 |
| --- | --- | --- |
| 根元素 | `.astryx-collapsible` + `data-density`（group 有 density 时）+ `data-divided="divided"` | ✅ 逐字符一致 |
| 触发按钮 | `<button type="button">` + `aria-expanded`（"true"/"false"）+ `aria-controls`（指向 content id） | ✅ 一致 |
| 关闭态 | content 元素**始终渲染**、由 `display:none` 隐藏（官方 `contentHidden` 类，无 `hidden` 属性、无 `aria-hidden`） | ✅ 一致（`.astryx-collapsible-content:not([data-open='open'])`） |
| `data-open` | 仅打开时输出 `data-open="open"`（trigger 与 content 都有） | ✅ 一致 |
| `data-chevron-position` | 始终输出（默认 `end`） | ✅ 一致 |
| 禁用 | `aria-disabled="true"` + `tabindex="-1"` + `data-disabled="disabled"` + 无 `data-astryx-pressable`；**无原生 `disabled`** | ✅ 一致 |
| pressable | 非禁用时 `data-astryx-pressable=""` | ✅ 一致 |
| trigger 内容 | `<span>`（triggerLabel: text-box-edge/trim/flex-grow）包 trigger 文本；end 时 chevron 在后、start 时在前 | ✅ 一致 |
| chevron | `<Icon size="sm" color="secondary">`：end→`chevronDown`（0°/180°），start→`chevronRight`（0°/90°，RTL `scaleX(-1)`），盒子固定 `--text-large-size` | ✅ 一致（内部类 + CSS 规则） |
| content 内层包装 | 始终一个裸 `<div>` 包 children（官方为 animatedLayout 的滑动盒） | ✅ 一致 |
| group 行 chrome | divided 时 item 画 `border-block-start`（`:first-child` 抑制）、density padding 在 trigger/content | ✅ 一致 |

## 样式映射（官方 `styles` + `densityStyles` + focus/press 组合）

| 官方 key | 要点 |
| --- | --- |
| `root` | `width:100%` |
| `trigger` | box-sizing、flex、space-between、pointer cursor（禁用 default）、body 字体 + `--text-large-*`、semibold、`--color-text-primary`、text-align start、`padding-block:0` + focusVisible 默认环重置 |
| `triggerLabel` | `text-box-edge: cap alphabetic` + `text-box-trim: trim-both` + `flex-grow:1` |
| `triggerDisabled` | `cursor: default` + `opacity: 0.5` |
| `chevron` / `chevronOpen` / `chevronClosed` / `chevronStart*` | 盒子取 `--text-large-size`、transform 过渡（duration-fast / ease-standard）、start 侧 `margin-inline-end: --spacing-2`、RTL 镜像 |
| `contentHidden` / `content` | `display:none` / body 字体 + `padding-block-start: --spacing-1` |
| `divided` | `border-block-start-width: --border-width`（`:first-child` → 0）+ style solid + `--color-border` |
| `densityStyles.*` | trigger `padding-block` spacing-1/2/3；content `padding-block-end` spacing-1/2/3 |
| `focusOutlineStyles.focusVisible` + `interactionOverlayStyles.pressedBackgroundColor` | `:focus-visible` 共享环 longhands；`--_press-paint` / `--_press-paint-image` 变量 + `:active`（coarse 下透明）+ `data-astryx-press` 手臂 |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| `animatedLayout`（布局高度动画手柄） | **W10-A06 已接线**（`motion/animatedLayout.ts` + `composables/useAnimatedLayout.ts`） | 传入 handle（`useAnimatedLayout({containerRef})`）时：打开/关闭在提交前 `measureBefore`、提交后 `animate`，内容之后的内容按主题 `--duration-medium`/`--ease-move`（缺省 410ms / `cubic-bezier(0.24,1,0.4,1)`）从旧位置滑到新位置；内容自身 `playLayoutChange` 现身（有 WAAPI 时 clip-path 边缘揭示，否则 opacity），关闭时 `holdLayoutExit` 负 end margin 让出空间并留屏淡出。不传 handle 时与官方默认一致（立即出现/消失）。Reduce Motion：细指针立即落位、粗指针 200ms 淡化。 |
| 关闭时焦点归还简化 | 官方 `useFocusLeavingChange` 的 commit 前后序列 + 模态修饰键判定未移植 | 「焦点在 content 内 → 关闭后移到 trigger」的主路径一致；极端场景（React 特有调度/修饰键）未覆盖 |
| 内部类 `astryx-collapsible__trigger-label` / `__chevron*` | ADR-1 | 不承诺稳定；主题契约在 4 个 `.astryx-collapsible*` target 类 + `data-*` |
| `data-testid` 不声明为 prop | Vue 会把 kebab prop 名 camel 化（`data-testid` → `dataTestid`），声明后反而收不到 attr | 走 attrs 透传到根元素，最终 DOM 与官方一致（parity 已覆盖） |
| press release 曲线复用全库共享实现 | `--astryx-press-alpha` 注册与 release 动画由 `styles/tokens.css` + 共享 press 控制器承担（与 Button 同款） | 按压视觉与主题 token 一致；release 时长为主题 token，不单列 keyframes |

## 未覆盖 / 后续（GAP 依赖见 docs/09-known-gaps.md 与 docs/parity/temp-pending-triage.md）

1. `animatedLayout` 的官方余量：`LayoutChangeSnapshot`（Vue 用 pre/post watch 替代）、
   `holdLayoutExit` 的 margin 校正循环（本版用测量高度一次给负 margin）、`holdLayoutSwap` /
   `playLayoutSwap` / `holdLayoutEdge`、可见带（band）滚动区优化 —— 见
   `packages/core/src/motion/README.md` §5。
2. 焦点归还的完整 `useFocusLeavingChange` 序列（content 内焦点记录、模态修饰键、焦点环按最后输入模态）。
3. 触摸按压的 release keyframes（依赖共享 `interactionOverlay` 的完整移植；当前为 token 化的简化表达）。
4. CollapsibleGroup 上下文内的 combined/嵌套组合（group 内再套 group）未纳入 fixtures（见 CollapsibleGroup.md）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。