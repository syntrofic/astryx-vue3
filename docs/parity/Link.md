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

`useLinkify` 扫描保留原始文本片段，对无全局标记及 Unicode 零宽匹配也能结束。

## 已登记偏差

1. **`useLinkify` 返回 `(string | VNode)[]`**（官方 `ReactNode[]`）：Vue 的渲染模型等价物；需要响应式时在
   `computed()` 中调用。
2. **`onClick` / `onKeyDown` 作为 props 声明**（不是 emits）：官方是原生鼠标/键盘事件语义；
   Vue 侧声明后由组件按禁用交互组合（`@click` 原生事件不声明 emits，ADR-5）。
3. **`useLinkComponent(as?)` 返回 `ComputedRef<Component>`**（官方返回 memo 组件）；内部 SafeLink
   逐行移植：`href`/`to` 任一被拒 → 渲染无目的地的 inert `<a>`，不调用 router、不回退另一目的地；
   自定义组件收到 `to = to ?? href`；原生 `'a'` 不收到 `to`。
4. **`LinkProvider`**：使用共享上下文键。响应式 `as` 优先于 Provider。
5. **下载与来源策略**：原生标签把 `download: true` 写为 `download=""`。自定义链接接收原始值和 `referrerPolicy` prop。
6. **禁用分支刻意跳过自定义 LinkComponent**（官方注释同义）：禁用链接不导航，自定义 router 组件
   可能要求活 href。
7. **`ref` 转发到自定义 router 组件**：原生 `a`/`button` 完全等价；自定义组件取组件实例 `$el`
   （Vue 无 React 的 ref 透传等价物）。
8. **无 `displayName` 静态属性**：Vue 组件名 `AstryxLink` / `AstryxLinkProvider`。

原生链接与路由组件都检查 `href` 和 `to`。禁用控件保留调用方的 tab 顺序，
强制输出正确的禁用语义。其他按键可到达 Vue 的原生 `@keydown` 和显式回调。

## 缺口（等待依赖组件/共享层落地后替换；GAP 依赖见 docs/09）

| 位置 | 依赖 | 当前状态 | 后续 |
| --- | --- | --- | --- |
| `Link/safeUrl.ts` | **utils/safeUrl**（Tier 0） | 逐字复制官方 `sanitizeUrl`/`isSafeUrl`/`isSafeDestination`；`utils/safeUrl` 尚未抽取（G15 代码复用债，无行为差异） | 抽取到 `utils/safeUrl` 后删除副本（`useLinkComponent` 共用） |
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
