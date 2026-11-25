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

1. **布局动画**通过共享 motion 手柄记录展开前后的尺寸，并在退出动画期间保留内容。
   省略手柄时直接展开或收起。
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
