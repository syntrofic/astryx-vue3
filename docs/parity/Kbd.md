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
