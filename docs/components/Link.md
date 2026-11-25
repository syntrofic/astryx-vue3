# Link

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：Action / Link · 官方源码 `Link`（1016 行）

A styled anchor for inline and standalone text navigation. Supports external links, underline variants, tooltips, and custom link components for router integration. Use it for navigating between pages or to external URLs.

## 官方 Props

_官方文档未提供 props 表_

**关键词**：`link`、`anchor`、`href`、`hyperlink`、`navigation`、`url`、`external`、`textlink`

## Vue 用法

# Link（链接 / 链接按钮）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Link/)
> `src/Link/Link.tsx`（548 行）、`index.ts`（23）、`LinkProvider.tsx`（69）、`LinkContext.ts`（41）、
> `types.ts`（23）、`computeTargetAndRel.ts`（31）、`useLinkComponent.ts`（64）、`useLinkify.tsx`（217）、
> `Link.doc.mjs`（423）。一致性报告：[docs/parity/Link.md](../../../../../docs/parity/Link.md)。

样式化链接：默认 `<a>`；无 `href` 时渲染为 `<button type="button">`（链接样式）；禁用时保留 Tab 焦点
并读作 disabled；外链自动 `target="_blank"` + `rel="noopener noreferrer"` + 外链图标 + 屏幕阅读器文案；
支持 `LinkProvider`/`as` 注入路由组件（Next.js Link 等）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Link.vue` | SFC：三分支（button / disabled anchor / anchor·自定义组件）合并为单根 + 子内容 |
| `Link.types.ts` | `LinkProps` / `LinkComponentType` / `LinkProviderProps` |
| `LinkProvider.vue` | provide 默认 link 组件（官方 `LinkProvider`） |
| `LinkContext.ts` | `LinkContext`（InjectionKey）+ `injectLinkContext()` 解包 computed |
| `useLinkComponent.ts` | 解析 `as → LinkProvider → 'a'`，包 SafeLink 校验目的地、注入 `to=href` |
| `useLinkify.ts` | 文本自动链接化（URL/邮箱/自定义 pattern），返回 `VNode[]` |
| `computeTargetAndRel.ts` | `target="_blank"` 时合并 `noopener noreferrer` |
| `safeUrl.ts` | **依赖阻塞（utils/safeUrl）**：阻断 `javascript:`/`vbscript:`/`data:text/html`（前置条件见偏差） |
| `pressOverlay.css` | 官方共享 `interactionOverlayStyles.pressedBackgroundColor` 的按压绘制（由 `index.ts` 引入） |
| `LinkTooltipWrapper.vue` | `tooltip` 的**条件包裹件**：无 tooltip 时不产生节点，有 tooltip 时渲染官方同构的 `components/Tooltip` |
| `Link.fixtures.ts` | parity:dom 输入，30 条 fixtures（含 `tooltip`） |
| `Link.test.ts` | 20 用例：三分支 / 颜色 / 外链 / rel / download / 禁用交互 / LinkProvider / useLinkify / tooltip 包裹层 / 按压绘制契约 |
| `index.ts` | 导出 Link / LinkProvider / useLinkComponent / useLinkify / 类型（= 官方导出集合） |

## 默认值（与官方逐条一致）

`hasUnderline=false`、`isDisabled=false`、`isExternalLink=false`、`isStandalone=false`、`type='body'`、
`color='accent'`、`display='inline'`、`maxLines=0`。

## 渲染分支（官方 `useInteractiveRole`）

| 条件 | 根元素 | 关键属性 |
| --- | --- | --- |
| `href` 且未禁用（role=link） | `<a>`（或 `as`/LinkProvider 组件） | `href`、`target`、`rel`、`data-astryx-pressable`、`data-color` |
| 无 `href` 但有 `onClick`，或 role=inert 且无 `href` | `<button type="button">` | `aria-disabled`（禁用时）、`data-astryx-pressable`（未禁用时） |
| 禁用且 `renderAsButton=false` | `<a>` **无 href** | `role="link"`、`aria-disabled="true"`、`tabindex=0`；刻意跳过 router 组件 |

- `isExternalLink && !renderAsButton`：`target="_blank"`、`rel` 合并、`<Icon icon="externalLink" size="xsm" color="inherit">`、
  `<VisuallyHidden>{newTabLabel}</VisuallyHidden>`（默认 `(opens in new tab)`）。
- 文本标签经内部 `<Text>` 渲染（`labelColor`：内建色 → `inherit`，让 label/下划线/图标同色）。
- 禁用交互：click `preventDefault+stopPropagation`；Enter/Space `preventDefault`，其它键转发调用方。

## DOM 契约

```html
<!-- 常规链接 -->
<a data-color="accent" href="/docs" data-astryx-pressable class="astryx-link"
   ><span class="astryx-text … astryx-link__label" data-type="body" data-color="inherit">Docs</span
   ><!--v-if--></a>

<!-- 外链 -->
<a data-color="accent" href="https://example.com" target="_blank" rel="noopener noreferrer"
   data-astryx-pressable class="astryx-link"
   ><span class="astryx-text …" data-type="body" data-color="inherit">GitHub</span
   ><span class="astryx-icon astryx-link__external-icon" data-size="xsm" data-color="inherit"
     aria-hidden="true"><svg …></svg></span
   ><span class="astryx-visually-hidden__clip">(opens in new tab)</span></a>

<!-- 禁用链接：无 href，保留焦点与 link 角色 -->
<a data-color="accent" role="link" tabindex="0" aria-disabled="true" class="astryx-link astryx-link--disabled">…</a>

<!-- 无 href → 链接样式按钮 -->
<button data-color="accent" type="button" data-astryx-pressable class="astryx-link astryx-link--button">…</button>
```

- 稳定类 `.astryx-link` + `data-color`（官方 `themeProps('link', {color})` + `reflectedAttributes`）；
  其余状态为内部类 `astryx-link--button|disabled|underline|standalone|truncating|in-clamped-text|...`。
- `data-astryx-pressable` 逐字符保留（官方 `pressableProps`，触摸按压模型契约）；未禁用 + 非禁用 anchor 时输出。
- 禁用按钮/链接**不输出** `data-astryx-pressable`；禁用 anchor 输出 `role="link"`/`aria-disabled`/`tabindex=0`。

## 行为 / API 映射

| 官方 | Vue 版 | 说明 |
| --- | --- | --- |
| `href?: string` | `href` | 目的地经 `isSafeUrl` 校验；被拒则不渲染 href（自定义组件由 SafeLink 整体拒绝，不调用 router） |
| `target` / `rel` / `download` / `referrerPolicy` | 同名 | `_blank` 自动补 `noopener noreferrer`；`download: true` → `download=""` |
| `onClick` | prop（**不是** emits） | 原生鼠标事件语义；禁用时不调用 |
| `onKeyDown` | prop | 禁用交互组合需要读取；其它原生事件靠 attrs 透传 |
| `tooltip?: string` | `tooltip` | 真实 `components/Tooltip`（元素触发器；hover/focus/tap 与 Escape 由 Tooltip 承担） |
| `type` / `size` / `weight` / `color` / `display` / `maxLines` | 同名 | 转发给内部 `Text` |
| `label?: string` | `label` | `aria-label`（仅图标链接需要） |
| `newTabLabel?: string` | `newTabLabel` | 缺省 `t('@astryx.link.newTab')` = `(opens in new tab)`（`Link.generated` 英文回退） |
| `as?: LinkComponentType` | `as`（string 或组件） | 覆盖 LinkProvider |
| `LinkProvider component` | `LinkProvider` SFC | provide `computed({component})`；`as` 优先 |
| `useLinkComponent(as?)` | 同名 composable | 返回 `ComputedRef<Component>`；SafeLink 校验 href/to、自定义组件收 `to=href` |
| `useLinkify(text, options?)` | 同名 | 返回 `VNode[]`（React 版 `ReactNode[]`） |
| `children` | **默认插槽** | 经内部 `<Text>` 渲染 |
| `ref` / `className` / `style` / `xstyle` | 组件 `ref`→`el` / props | `ref` 暴露根 DOM（自定义 router 组件时取 `$el`，见偏差） |

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 / 替换时机 |
| --- | --- | --- |
| `tooltip` prop 的实现 | **已清（真实 Tooltip）** | 官方 `<Tooltip content placement="above">{linkElement}</Tooltip>`；删除占位 `LinkTooltip.vue`，`LinkTooltipWrapper.vue` 只做条件包裹（无 tooltip 时零节点），行为/aria/视觉全归 `components/Tooltip`。`tooltip` 已进 parity fixtures |
| `safeUrl.ts` | **依赖阻塞（utils/safeUrl）** | utils 为共享目录、非本批写入范围；当前逐字复制官方实现。前置条件：官方 `src/utils/safeUrl.ts` 落到 `packages/core/src/utils/safeUrl.ts` 并从 `utils/index.ts` 导出 → 删除副本改 import（`useLinkComponent` 共用） |
| `TextClampContext` 非 layer-scoped | **依赖阻塞（Layer）** | 官方 layer-scoped context；当前普通 InjectionKey。前置条件同 Item/RadioList：Layer 提供 surface 级复位钩子 + `composables/createLayerScopedContext` |
| 触摸按压的绘制 | **已清（pressOverlay.css）** | 官方 `interactionOverlayStyles.pressedBackgroundColor`（mouse `:active` 臂 / coarse 让位 / `data-astryx-press=on/fading` 的 image 层 / `--astryx-press-alpha` / 释放 keyframes）逐条复刻为 `pressOverlay.css`，由 `index.ts` 引入；行为端由共享 `usePressFeedback()` 驱动 |
| `newTabLabel` 英文回退 | 已接线（i18n） | `props.newTabLabel ?? t('@astryx.link.newTab')`；无 Provider 时英文回退，DOM 不变 |
| `useLinkify` 返回类型 | Vue 语义 | 官方 hook 用 `useMemo`；Vue 版为普通函数返回 `VNode[]`，需要响应式时在外层 `computed()` 调用 |
| `ref` 转发到自定义 router 组件 | 未覆盖 | Vue 无法像 React 一样把 DOM ref 透传给任意自定义组件；当前取组件实例 `$el`（若存在）。原生 `a`/`button` 完全等价 |
| `pressedBackgroundColor` 的 coarse-pointer 分支 | **已覆盖** | `pressOverlay.css` 的 `@media (pointer: coarse)` 让位与 image 层规则（CSS 契约测试覆盖） |
| `LinkProvider` 的 `component` 变化 | Vue 语义 | provide 的是 computed，消费者经 `injectLinkContext()` 解包，支持响应式替换 |

## 示例

```vue
<script setup lang="ts">
import {Link, LinkProvider} from '@syntrofic/core/Link';
import RouterLink from 'vue-router'; // 示例：自定义 router 组件
</script>

<template>
  <!-- 应用根部：把所有 Astryx 链接换成 router 组件 -->
  <LinkProvider :component="RouterLink">
    <Link href="/docs">Documentation</Link>

    <!-- 外链：新标签页 + 图标 + 屏幕阅读器文案 -->
    <Link href="https://github.com" is-external-link>GitHub</Link>

    <!-- 颜色 / 下划线 / 独立链接 -->
    <Link href="/settings" color="secondary">Settings</Link>
    <Link href="/privacy" has-underline>Privacy Policy</Link>
    <Link href="/changelog" is-standalone>Changelog</Link>

    <!-- 无 href：链接样式按钮（语义为按钮） -->
    <Link @click="doSomething">Run action</Link>

    <!-- 禁用：保留 Tab 焦点、读作 disabled、不导航 -->
    <Link href="/admin" is-disabled>Admin</Link>

    <!-- 行内链接继承周围文本尺寸 -->
    <Text type="large">Read our <Link href="/terms" type="inherit">terms</Link> first.</Text>

    <!-- 悬停 tooltip（真实 Tooltip 组件） -->
    <Link href="/x" tooltip="More information">Info</Link>
  </LinkProvider>
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Link/Link.test.ts   # 20 passed
node scripts/parity/parity-dom.mjs Link   # fixtures ✅ 30 / ❌ 0
node scripts/parity/parity-css.mjs Link   # keys 15 · ✅ 15 · ❌ 0
```

## 一致性

# Link 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的
  `packages/core/src/Link/Link.tsx`（548 行）、`index.ts`（23）、`LinkProvider.tsx`（69）、
  `LinkContext.ts`（41）、`types.ts`（23）、`computeTargetAndRel.ts`（31）、
  `useLinkComponent.ts`（64）、`useLinkify.tsx`（217）、`Link.doc.mjs`（423）。
- Vue 实现：`packages/core/src/components/Link/`
  （`Link.vue` / `Link.types.ts` / `LinkProvider.vue` / `LinkContext.ts` / `useLinkComponent.ts` /
  `useLinkify.ts` / `computeTargetAndRel.ts` / `safeUrl.ts` / `LinkTooltipWrapper.vue` /
  `pressOverlay.css` / `Link.fixtures.ts` / `Link.test.ts` / `index.ts` / `README.md`）。
- **结论：DOM ✅ / 样式 ✅ / 行为 ✅（`tooltip` 已用真实 Tooltip；按压绘制已按共享
  interactionOverlay 复刻；`safeUrl` 与 TextClampContext 的 layer-scoped 为依赖阻塞，见偏差）**

## 覆盖

- fixtures **30** 条（含 `tooltip` 真实 Tooltip 分支）：
  - 颜色 6 个 + 默认；
  - `hasUnderline`、`isStandalone`、`label`；
  - `type` inherit/large、`size` lg、`weight` semibold、`display` block、`maxLines` 1/2；
  - 外链（默认文案、自定义 `newTabLabel`、clamped 内）；
  - `target="_blank"`、`rel` 合并、`download` 字符串/布尔、`referrerPolicy`；
  - 禁用（href / 外链）、无 href 的 `<button>`（启用/禁用）。
- 组件单测 **20** 例：SSR 稳定类/data-color/pressable、内部 Text 标签与 inherit 颜色、
  每个 color、无 href→button、禁用 anchor（无 href/role/tabindex/aria-disabled）、禁用 button、
  外链（target/rel/icon/视觉隐藏文案）、`_blank` rel 合并、download/referrerpolicy、
  不安全目的地（无 href）、underline/standalone/truncating（内联 line-clamp）、SSR 不渲染 tooltip、
  onClick 启用/禁用、禁用 Enter/Space 拦截、LinkProvider 注入（`to=href`）、`as` 覆盖 Provider、
  `useLinkify`（builtin URL/email + 自定义 pattern）、tooltip 包裹层结构、
  pressOverlay.css 的按压绘制契约。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs Link
#   Link（30 fixtures）→ fixtures ✅ 30 / ❌ 0

node scripts/parity/parity-css.mjs Link
#   keys 15 · ✅ 15 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/Link/Link.test.ts
#   20 passed
```

## L3 style key 明细（`docs/specs/css/Link.json`，15 keys 全 ✅）

| 组 | key | 声明数 | 结果 |
| --- | --- | --- | --- |
| `styles` | base（display/max-width/align/gap/字体继承/下划线 hover/cursor/transition/focus 默认） | 15 | ✅ |
| `styles` | truncating（min-width） | 1 | ✅ |
| `styles` | label（min-width） | 1 | ✅ |
| `styles` | buttonReset（透明背景/去边框/去 padding/text-align/pointer-events/position） | 6 | ✅ |
| `styles` | inClampedText（display inline + 负 outline-offset） | 2 | ✅ |
| `styles` | externalIconInClampedText（margin-inline-start + vertical-align） | 2 | ✅ |
| `styles` | hasUnderline | 1 | ✅ |
| `styles` | disabled（cursor/opacity/pointer-events） | 3 | ✅ |
| `styles` | standalone（body 字号/行高） | 2 | ✅ |
| `linkColorStyles` | primary / secondary / accent（含 hover `color-mix`） | 各 2 | ✅ |
| `linkColorStyles` | disabled / placeholder / inherit | 各 1 | ✅ |

附：focus ring 的 4 条 longhand（`outline-width/style/color/offset`，`:focus-visible` 分支）来自官方共享
`utils/focusOutline.stylex.ts`；Link spec 的 `importedStyleModules: utils.json` 允许其出现在 SFC 中。
按压态 `interactionOverlayStyles.pressedBackgroundColor` 的触摸分支已由 `pressOverlay.css` 复刻。

## DOM 契约（三分支）

```html
<!-- 常规：role=link -->
<a data-color="accent" href="/docs" data-astryx-pressable class="astryx-link"
  ><span class="astryx-text … astryx-link__label" data-type="body" data-color="inherit">Docs</span
  ><!--v-if--></a>

<!-- 禁用：无 href、role=link、tabindex=0、aria-disabled；刻意跳过 router 组件 -->
<a data-color="accent" role="link" tabindex="0" aria-disabled="true"
   class="astryx-link astryx-link--disabled">…</a>

<!-- 无 href → 链接样式按钮 -->
<button data-color="accent" type="button" data-astryx-pressable
        class="astryx-link astryx-link--button">…</button>
```

- 稳定类 `.astryx-link` + `data-color`（官方 `themeProps('link', {color})` + `reflectedAttributes`，
  reflected 在调用方 props 之后展开 → 调用方同名 `data-*` 不覆盖）；
- `data-astryx-pressable` 逐字符保留（官方 `pressableProps`；未禁用时输出）；
- 内部类：`astryx-link--button|in-clamped-text|underline|standalone|disabled|truncating`、
  `astryx-link__label|external-icon|tooltip`（parity:dom 忽略）；
- 外链：`target="_blank"` + 合并后的 `rel`、`<Icon icon="externalLink" size="xsm" color="inherit">`
  （复用共享 Icon 组件）、`<VisuallyHidden>"(opens in new tab)"</VisuallyHidden>`
  （复用共享 VisuallyHidden 组件）。

## 已登记偏差

1. **`useLinkify` 返回 `VNode[]`**（官方 `ReactNode[]`）：Vue 的渲染模型等价物；需要响应式时在
   `computed()` 中调用。
2. **`onClick` / `onKeyDown` 作为 props 声明**（不是 emits）：官方是原生鼠标/键盘事件语义；
   Vue 侧声明后由组件按禁用交互组合（`@click` 原生事件不声明 emits，ADR-5）。
3. **`useLinkComponent(as?)` 返回 `ComputedRef<Component>`**（官方返回 memo 组件）；内部 SafeLink
   逐行移植：`href`/`to` 任一被拒 → 渲染无目的地的 inert `<a>`，不调用 router、不回退另一目的地；
   自定义组件收到 `to = to ?? href`；原生 `'a'` 不收到 `to`。
4. **`LinkProvider` 的 context 形态**：官方 `createSharedContext`；Vue 用 `InjectionKey` +
   `provide(computed({component}))`，读侧 `injectLinkContext()` 解包。`as` 优先于 Provider。
5. **`download: true` → `download=""`**：Vue 对非布尔属性会把 `true` 渲染成 `"true"`，组件内显式归一化。
6. **禁用分支刻意跳过自定义 LinkComponent**（官方注释同义）：禁用链接不导航，自定义 router 组件
   可能要求活 href。
7. **`ref` 转发到自定义 router 组件**：原生 `a`/`button` 完全等价；自定义组件取组件实例 `$el`
   （Vue 无 React 的 ref 透传等价物）。
8. **无 `displayName` 静态属性**：Vue 组件名 `AstryxLink` / `AstryxLinkProvider`。

## 缺口（等待依赖组件/共享层落地后替换；GAP 依赖见 docs/09）

| 位置 | 依赖 | 当前状态 | 后续 |
| --- | --- | --- | --- |
| `Link/safeUrl.ts` | **utils/safeUrl**（Tier 0） | 逐字复制官方 `sanitizeUrl`/`isSafeUrl`/`isSafeDestination`；`utils/safeUrl` 尚未抽取（G15 代码复用债，无行为差异） | 抽取到 `utils/safeUrl` 后删除副本（`useLinkComponent` 共用） |
| `TextClampContext` 非 layer-scoped | **Layer/layerScopedContext** | **TEMP-PENDING（G12）**：普通 InjectionKey，默认 false | G12 落地后改 layer-scoped |
| `newTabLabel` 英文回退 | 已接线（i18n） | `props.newTabLabel ?? t('@astryx.link.newTab')`；模块级 `registerEnglishFallback(Link.generated)` | —（无 Provider 时仍输出 `(opens in new tab)`） |

已清项（2026-11-25）：**`tooltip` prop** 已接线真实 `components/Tooltip`（官方 `<Tooltip content placement="above">{linkElement}</Tooltip>` 同构）。
`LinkTooltipWrapper.vue` 只保留官方同构的**条件包裹**（无 tooltip 时零节点；有 tooltip 时由 Tooltip 的元素触发器模式输出
`display:contents` 包裹 + layer），hover/focus/tap 延迟、Escape/外部按下关闭、`aria-describedby` 全部由 Tooltip 承担；
占位 `LinkTooltip.vue` 已删除，`tooltip` 已进 parity fixtures（30 条含 tooltip 分支）。
**触摸按压绘制**同样已清：`pressOverlay.css` 复刻官方 `interactionOverlayStyles.pressedBackgroundColor`
（mouse `:active` 臂 / coarse 让位 / `data-astryx-press=on/fading` image 层 / `--astryx-press-alpha` / 释放 keyframes），
由 `index.ts` 引入并受 CSS 契约测试覆盖。

## 未覆盖 / 已知限制

- `useLinkify` 的响应式细节：Vue 版返回一次性 `VNode[]`（官方 `useMemo`），需要响应式时由调用方
  在 `computed()` 中调用；其余 pattern 优先级/重叠/零长匹配保护与官方逐行一致，无已知行为差异。
- 自定义 router 组件的端到端导航（SafeLink 的 `to` 注入已在单测用 stub 组件验证，未接真实 vue-router）。
- `download` 布尔在真实浏览器下载行为（只验证了属性渲染）。
- `tooltip` 的 L5 视觉（parity:visual 未跑）；行为由 Tooltip 组件自身单测覆盖。
- 触摸按压绘制的真实手感（合成线程动画）未做视觉回归；仅以 CSS 契约断言（pressOverlay.css 测试）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。