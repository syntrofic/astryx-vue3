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
| hydration 语义 | Vue 等价 | 官方 `useSyncExternalStore(subscribe, isApplePlatform, false)`；Vue SSR 和水合首帧采用 false，水合后检测；普通客户端挂载直接检测平台 |

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Kbd/Kbd.test.ts   # 8 passed
node scripts/parity/parity-dom.mjs Kbd   # ✅ 13/13
node scripts/parity/parity-css.mjs Kbd   # keys 2 · ✅ 2
```
