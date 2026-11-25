# Command Palette Input

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Overlay / CommandPalette · 官方源码 `CommandPalette`（1944 行）

Search input slot. Auto-focuses on mount. Wires to command palette context when used inside CommandPalette.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `placeholder` | `string` |  | `'Search…'` | Placeholder text for the input. |
| `label` | `string` |  | `` | Accessible label for the query field, announced by screen readers. Defaults to the translated "Search commands"; the placeholder is never used as the name. |
| `hasAutoFocus` | `boolean` |  | `true` | Auto-focus the input when mounted. Automatically disabled when inside an inline command palette. |
| `endContent` | `ReactNode` |  | `` | Content rendered at the trailing end of the input, after the spinner. Use for clear buttons or keyboard shortcut hints. |
| `value` | `string` |  | `` | Search value. When omitted inside CommandPalette, reads from context. |
| `onValueChange` | `(value: string) => void` |  | `` | Called when search value changes. When omitted inside CommandPalette, writes to context. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization. Must be a stylex.create() value. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# CommandPaletteInput 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/CommandPalette/CommandPaletteInput.tsx`（385 行）+ `CommandPaletteInput.doc.mjs`（170 行）
- Vue 实现：`packages/core/src/components/CommandPalette/CommandPaletteInput.vue`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（附下方已登记偏差）**

## 覆盖

- `parity:dom`：8 fixtures 全 ✅——default / placeholder / label / aria-label /
  `hasAutoFocus=false` / `endContent` / 受控 value / className。独立使用时角色为
  `searchbox`、无 `aria-expanded`/`aria-autocomplete`/`aria-controls`、
  `data-autofocus="true"`、显式 `type=text` + `enterkeyhint=search` + `autocorrect=off`、
  `value` 未受控时不输出。
- `parity:css`：随目录聚合覆盖 wrapper / icon / end / spinner / input 五个 style key（全 ✅），
  含 `@starting-style` 与 `@media (pointer: coarse) @supports (-webkit-touch-callout:none)`
  的 16px 下限。
- 行为（11 例）：输入触发 `onValueChange`；受控 value 只上报不改 DOM；
  `onKeyDown` prop 先于 combobox 委托执行；`@@focus`/`blur` 走交互模态判定；
  面板内 `role=combobox`、`aria-expanded` 恒布尔、listbox 存在时才连
  `aria-controls` / `aria-activedescendant`（见 CommandPalette.test.ts）。

## 已登记偏差

1. **交互模态跟踪为最小实现**：官方 `useInteractionModalityTracking` 还跟踪「自上次指针
   按下以来每次按键是否都发生在文本输入控件内」（`isTextEntrySincePointer`），用于精确
   决定文本输入框的焦点环。Vue 版只区分键盘/指针（`interactionModality.ts`），因此
   Chromium 里「指针聚焦文本输入框」的焦点环收窄行为与官方一致（不画环），但官方更
   细的模态细节未覆盖。焦点环声明放在 `command-palette-extra.css`（官方来自共享
   `focusOutline.stylex.ts`，不在本组件 spec 内，单独成文件避免 parity:css 误判）。
2. **忙碌播报路由**：官方在原生模态内走该 `<dialog>` 的 live region（AST-086 FR14）；
   Vue 版走页面级 polite 通道（`composables/useAnnounce` 缺模态路由，G12）。
   「每次忙碌开始只播报一次」「settle 后丢弃尚未播报的忙碌开始」语义保留
   （`useBusyAnnouncement.ts` 用取消 rAF + 已播报标记实现）。
3. **事件执行顺序/形态**：官方 `onChange` 是 React 的 ChangeEventHandler；Vue 版在原生
   `input` 事件里依次调用内部值写回（context / onValueChange / 内部回退）再调用
   `onChange`，与官方顺序一致。`onInput` 等其余原生事件仍随 attrs 透传到 `<input>`
   （与官方 `{...props}` 落点一致）。
4. **未受控输入的回退**：官方未受控时 `<input>` 自管理值；Vue 版在「无 value prop、
   无 context、无 onValueChange」时用内部 ref 承接输入并 `emit('update:value')`，
   保证独立可用（官方无对应事件，属 Vue 增补，不影响 DOM/受控语义）。
5. **i18n**：默认文案固定为官方 en fallback（`Search…` / `Search commands` / `Loading`）。

## 未覆盖 / 后续

- 视觉一致性（`parity:visual`）未运行。
- 自动聚焦依赖 `requestAnimationFrame`：jsdom 下断言属性而非真实焦点（真实浏览器验收）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。