# Kbd

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：Content / Kbd · 官方源码 `Kbd`（270 行）

Renders a keyboard shortcut as styled key badges. Use Kbd in tooltips, menus, and help text to show key combinations.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `keys` | `string` | ✅ | `` | Keyboard shortcut string. Use "+" to separate keys. Special keys: mod (⌘ on Apple platforms, Ctrl elsewhere), ctrl, alt and shift (Apple symbols on Apple platforms, Ctrl, Alt and Shift text elsewhere), meta (⌘ on Apple platforms, Win elsewhere and before hydration), enter, backspace, escape, tab, up, down, left, right, plus. Aliases: esc for escape and return for enter. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value: not an inline style object like style={{}}. |
| `className` | `string` |  | `` | CSS class name for the root element. Prefer xstyle for styling; className is provided for integration with non-StyleX systems. |
| `style` | `CSSProperties` |  | `` | Inline styles for the root element. Prefer xstyle for styling; inline styles bypass StyleX optimization. |
| `ref` | `React.Ref<HTMLSpanElement>` |  | `` | Ref forwarded to the shortcut group element. |

**关键词**：`kbd`、`keyboard`、`shortcut`、`hotkey`、`keybinding`、`keystroke`、`keycombo`、`modifier`、`accelerator`

## Vue 用法

# Kbd（键盘快捷键）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Kbd/)
> `src/Kbd/Kbd.tsx`（259 行）+ `Kbd.doc.mjs` + `index.ts` + `src/i18n/generated-english/Kbd/Kbd.generated.ts`。
> 一致性报告：[docs/parity/Kbd.md](../../../../../docs/parity/Kbd.md)。

把 `keys="mod+k"` 渲染成一组键帽：`<span role="img" aria-label="Control + K">` 包
`<kbd aria-hidden="true">Ctrl</kbd><kbd aria-hidden="true">K</kbd>`。
平台感知（macOS 上 `mod` → ⌘），SSR 安全（服务端用非 Apple 快照，客户端挂载后切换）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Kbd.vue` | SFC：键位解析 / 平台 / 可访问名 / 键帽列表 |
| `Kbd.types.ts` | `KbdProps` |
| `Kbd.fixtures.ts` | 13 条 fixtures（mod、组合键、特殊键、别名、literal plus、大小写空白） |
| `Kbd.test.ts` | 8 用例：SSR 结构 / 键帽数 / aria-label / 符号 / 大小写归一 / macOS 切换 / 忽略调用方 aria-label |
| （i18n） | 直接 import 官方 `i18n/generated-english/Kbd/Kbd.generated`；模块级 `registerEnglishFallback` + setup 内 `useComponentTranslator()`（无独立 shim 文件） |
| `index.ts` | 导出组件与类型 |

## API 映射

| 官方 | Vue 版 | 说明 |
| --- | --- | --- |
| `keys: string`（必填） | `keys` | `+` 分隔；别名 `esc→escape`、`return→enter`；`plus` = 字面 `+`；大小写/空格归一 |
| 特殊键 | `mod/ctrl/alt/shift/meta/enter/backspace/escape/tab/up/down/left/right/plus` | Apple 平台显示符号（⌘⌃⌥⇧），其它平台显示短文本（Ctrl/Alt/Shift/Win），SSR 用非 Apple 文本 |
| 可访问名 | `aria-label` | 由口播词拼成（"Command + K" / "Control + K"）；**调用方 aria-label 被忽略**（官方语义） |
| `xstyle` / `className` / `style` / 其它 attrs | attrs/props | `{...rest}` 最先展开，`role`/`aria-label` 固定 |
| 无 children | - | Kbd 不读插槽（官方 Kbd 丢弃 children；error 消息提示） |

## DOM 契约

```html
<span class="astryx-kbd" role="img" aria-label="Control + K">
  <kbd class="astryx-kbd-key" aria-hidden="true">Ctrl</kbd>
  <kbd class="astryx-kbd-key" aria-hidden="true">K</kbd>
</span>
```

两个稳定类都是官方 `themeProps('kbd')` / `themeProps('kbd-key')` 的产物（无 data-* 反射）。

## 偏差 / TEMP-PENDING

| 项 | 类型 | 说明 |
| --- | --- | --- |
| i18n | 已接线 | 官方模式：`registerEnglishFallback(Kbd.generated)` + `useComponentTranslator()`；19 条 `@astryx.kbd.*` key 与 `@astryx.kbd.shortcut` ICU 插值。无 Provider 时英文回退，DOM 不变 |
| 平台检测 | 已用共享 `composables/platform.ts` | 与官方 `isApplePlatform` 逐行一致 |
| hydration 语义 | Vue 等价 | 官方 `useSyncExternalStore(subscribe, isApplePlatform, false)`；Vue 初始 false + `onMounted` 检测（不产生 hydration mismatch） |

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Kbd/Kbd.test.ts   # 8 passed
node scripts/parity/parity-dom.mjs Kbd   # ✅ 13/13
node scripts/parity/parity-css.mjs Kbd   # keys 2 · ✅ 2
```

## 一致性

# Kbd 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的 `packages/core/src/Kbd/Kbd.tsx`（259 行）、
  `Kbd.doc.mjs`、`index.ts`、`src/i18n/generated-english/Kbd/Kbd.generated.ts`（19 条英文文案）、
  `src/utils/isApplePlatform.ts`。
- Vue 实现：`packages/core/src/components/Kbd/`
  （`Kbd.vue` / `Kbd.types.ts` / `Kbd.fixtures.ts` / `Kbd.test.ts` / `index.ts` / `README.md`）。
- **结论：DOM ✅ / 样式 ✅ / 行为 ✅（i18n 已接线：`useComponentTranslator` + 官方 Kbd generated-english，见下）**

## 覆盖

- fixtures **13** 条：`mod+k`、`ctrl+shift+p`、`mod+shift+p`、enter、backspace、tab、escape、
  esc 别名、return 别名、方向键组合、literal `plus`、字母、大小写/空格归一。
- 组件单测 **8** 例：SSR 结构（role/aria-label/稳定类/无 data-*）、每个键一个 `<kbd aria-hidden>`、
  SSR 用非 Apple 文本与口播名、特殊键符号与别名、可访问名拼接、大小写/空白归一、
  macOS 挂载后切换 ⌘、调用方 `aria-label` 被忽略。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs Kbd
#   Kbd（13 fixtures）→ fixtures ✅ 13 / ❌ 0

node scripts/parity/parity-css.mjs Kbd
#   keys 2 · ✅ 2 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/Kbd/Kbd.test.ts
#   8 passed
```

L3 style key：`wrapper`（4 声明）、`kbd`（18 声明）全 ✅。

## DOM 契约

```html
<span class="astryx-kbd" role="img" aria-label="Control + K">
  <kbd class="astryx-kbd-key" aria-hidden="true">Ctrl</kbd>
  <kbd class="astryx-kbd-key" aria-hidden="true">K</kbd>
</span>
```

- 稳定类 `.astryx-kbd`（根）与 `.astryx-kbd-key`（每个键帽）来自官方 `themeProps('kbd')` /
  `themeProps('kbd-key')`，**无 data-* 反射**；
- `role="img"` + `aria-label` 固定输出（调用方 `aria-label` 被忽略，官方文档明示）；
- 键帽 `aria-hidden="true"`（视觉符号对 AT 无意义，可访问名由口播词拼接）。

## 已登记偏差 / 缺口（GAP 依赖见 docs/09）

| 项 | 类型 | 说明 |
| --- | --- | --- |
| i18n 文案（19 key） | 已接线 | 模块级 `registerEnglishFallback(Kbd.generated)` + setup 内 `useComponentTranslator()`；所有 `@astryx.kbd.key.*` 与 `@astryx.kbd.shortcut`（ICU `{shortcut} + {key}`）经 translator 解析。无 Provider 时回退 shipped 英文，DOM 不变；原 `Kbd/i18n.ts` shim 已删除 |
| 平台检测 | 已共享 | 使用 `composables/platform.ts` 的 `isApplePlatform`（与官方逐行一致） |
| SSR / hydration | Vue 等价 | 官方 `useSyncExternalStore(subscribe, isApplePlatform, false)`：服务端非 Apple 快照；Vue 初始 `isMac=false` + `onMounted` 检测，无 hydration mismatch |
| `keys` 非字符串的开发期错误 | 已共享 | 使用 `composables/devWarning.ts` 的 `devPropError`（官方同款 `Kbd: keys must be …`） |
| 无 `displayName` 静态属性 | Vue 语义 | Vue 组件名 `AstryxKbd` |
| 不读 children | 与官方一致 | 官方 Kbd 丢弃 children；Vue 不声明插槽。开发期错误消息提示「Kbd does not read children」 |

## 未覆盖

- 真实 macOS 设备上的平台文案（单测通过 mock `navigator.platform` 覆盖了逻辑分支）。
- 非英文 locale 下的本地化文案快照（由 i18n 基础设施单测覆盖；本组件只验证无 Provider 时的英文回退）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。