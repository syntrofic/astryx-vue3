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
| `useLinkify(text, options?)` | 同名 | 返回 `(string | VNode)[]`（React 版 `ReactNode[]`） |
| `children` | **默认插槽** | 经内部 `<Text>` 渲染 |
| `ref` / `className` / `style` / `xstyle` | 组件 `ref`→`el` / props | `ref` 暴露根 DOM（自定义 router 组件时取 `$el`，见偏差） |

`useLinkify` 扫描保留原始文本片段，对无全局标记及 Unicode 零宽匹配也能结束。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 / 替换时机 |
| --- | --- | --- |
| `tooltip` prop 的实现 | **已清（真实 Tooltip）** | 官方 `<Tooltip content placement="above">{linkElement}</Tooltip>`；删除占位 `LinkTooltip.vue`，`LinkTooltipWrapper.vue` 只做条件包裹（无 tooltip 时零节点），行为/aria/视觉全归 `components/Tooltip`。`tooltip` 已进 parity fixtures |
| `safeUrl.ts` | **依赖阻塞（utils/safeUrl）** | utils 为共享目录、非本批写入范围；当前逐字复制官方实现。前置条件：官方 `src/utils/safeUrl.ts` 落到 `packages/core/src/utils/safeUrl.ts` 并从 `utils/index.ts` 导出 → 删除副本改 import（`useLinkComponent` 共用） |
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

链接的 `as` 与 LinkProvider 均响应更新。禁用锚点保留调用方的 `tabindex`，本地和自定义链接路径共用目标校验。
