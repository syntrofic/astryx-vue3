# Theme

> 状态：**todo** · Tier 0 · 地基 · 官方分类：Utility / Utilities · 官方源码 `theme`（13569 行）

Wraps a subtree with a specific Astryx theme. For static production themes, use `astryx theme build` and import the generated CSS plus built theme object for first-paint and SSR performance. Use runtime `defineTheme()` when themes are dynamic or for prototyping.

`defineTheme` accepts a `tokens` object whose keys are CSS custom property names (always prefixed with `--`). Common token names include `--color-accent`, `--color-background-surface`, `--color-background-body`, `--color-text-primary`, `--color-text-secondary`, `--radius-container`, `--spacing-1` through `--spacing-6`. Values can be a string (same for light/dark) or a `[light, dark]` tuple.

Example:
```ts
import {defineTheme} from '@astryxdesign/core/theme';
const myTheme = defineTheme({
  name: 'ocean',
  tokens: {
    '--color-accent': ['#0077B6', '#48CAE4'],
    '--color-background-surface': ['#F0F8FF', '#0A1628'],
    '--color-text-primary': ['#0A1317', '#FFFFFF'],
    '--radius-container': '16px',
  },
});
```

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `theme` | `DefinedTheme` | ✅ | `` | Theme object to apply. Prefer built theme objects for static production themes; use runtime `defineTheme()` for dynamic themes. Its `motion` can set `tempo` (0.75–1.5) and `character` (`'crisp' \| 'standard' \| 'expressive'`). A color mode goes in `mode`: `theme="light"` applies no theme. |
| `mode` | `'light' \| 'dark' \| 'system'` |  | `'system'` | Color mode. System takes the page’s light or dark scheme: reset.css makes it the reader’s preference, and the page or its host can set the root’s scheme itself. |
| `children` | `ReactNode` | ✅ | `` | Content to render with the theme. |

**关键词**：`theme`、`theming`、`provider`、`color-scheme`

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# Theme 一致性报告（主题引擎）

- 官方来源：
  - `.reference/node_modules/@astryxdesign/core/src/theme/`（`Theme.tsx` 525 行、`defineTheme.ts` 1200 行、
    `useTheme.ts` 595 行、`tokens.ts` 148 行、`generateThemeRules.ts` 2268 行、`tokenValues/tokenReferences/...`；
    目录合计约 12.6k 行，另有 `palette/`、`hct.ts` 等 >13k 行依赖）
  - `src/utils/color.ts`、`src/utils/parseStyleKey.ts`、`src/privateAttributes/{scheme,press,reducedMotion}.ts`
  - `.reference/node_modules/@astryxdesign/theme-neutral/dist/theme.css`（vendor 主题 CSS 的作用域契约）
  - 官方文档：`Theme.doc.mjs`、`useTheme.doc.mjs`、`useThemeName.doc.mjs`
- Vue 实现：`packages/core/src/theme/`（`Theme.vue`、`defineTheme.ts`、`tokens.ts`、`useTheme.ts`、
  `generateThemeRules.ts`、`tokenDefaults.ts` 等；详见同目录 `README.md`）
- 结论：**优先级 API 全部可用** —— ① Theme 切换 light/dark/system；② `useTheme` 读取令牌（light/dark
  解析、`var()` 链与 `color-mix()` 求值）；③ `defineTheme` 自定义主题（`extends` + tokens 覆盖，含
  components / localTokens / onDark / onLight）。运行时主题 CSS 输出面与官方逐项同构。
  未移植项在下方「已登记偏差 / 裁剪」逐条说明。
- 覆盖：4 个测试文件、**67 用例**（`tokens.test.ts` 12 / `defineTheme.test.ts` 21 /
  `generateThemeRules.test.ts` 15 / `Theme.test.ts` 19，含 MediaTheme SSR 与 vendor 主题 CSS
  `@scope` 契约用例）。

## 1. Theme.vue 与官方 Theme.tsx 输出面对照

| 官方输出项 | 官方行为 | Vue 实现 | 一致性 |
| --- | --- | --- | --- |
| 容器元素 | `<div>`，`display: contents` | `<div class="astryx-theme__root">`，SFC `<style>` 中 `display: contents` | ✅（类名为内部类，parity:dom 忽略） |
| 继承文字默认值 | `color/font-family/font-size/line-height` 用 CSS 变量 | 同左，同一组声明 | ✅ |
| `data-astryx-theme` | `applied?.name`（无主题时不输出） | 同左；非主题值（如 `theme="dark"`）走「无主题」分支 | ✅ |
| `data-theme` | `mode === 'system' ? undefined : mode` | 同左 | ✅ |
| `color-scheme` | 强制模式 → `light` / `dark`；system 且在强制模式父级下 → `light dark`；其余不声明（继承根） | 内部修饰类 `astryx-theme__scheme-{light,dark,system}` 表达同一三态 | ✅（DOM 属性等价；类名内部化） |
| 根 Theme 同步 `<html data-theme>` | `light`/`dark` 设置，`system` 移除 | 同左（`onMounted` + watch，卸载清理） | ✅ |
| 根 Theme 同步 `<html data-astryx-theme>` | 主题名 / 移除 | 同左 | ✅ |
| 根 Theme 同步 `<html data-astryx-scheme>` | 强制模式写 `mode`；system 写页面根 scheme（reset.css 下常为 null） | 强制模式写 `mode`；system 恒 null | ⚠️ 页面根 scheme 探测裁剪（见偏差 3） |
| 嵌套 Theme | 不再同步 `<html>`，只作用子树 | 同左（`ThemeNestingContext` → Vue provide/inject） | ✅ |
| 未构建主题样式注入 | `useInsertionEffect` 写两张 `<style>` 到 `head`：`data-astryx-theme-prose` / `data-astryx-theme` / `data-astryx-id`，内容为 `@layer reset, astryx-base, astryx-theme;` + `@layer reset{...}` / `@layer astryx-theme{...}` | `onMounted` + theme watch 写同样的两张表（`themeInjection.ts` 模块级共享表，多实例同名主题共用一份） | ✅（时机为挂载后，官方为绘制前；见偏差 20） |
| 已构建主题（`__built`） | 跳过注入，只输出属性 | 同左 | ✅ |
| 无 Provider 时的 `useTheme` 回退 | `<html>` 属性 MutationObserver + 注册表 | 同左（共享 refcount observer + 模块级状态） | ✅ |
| reduced-motion 标记 | theme reduce motion 为 `'always'` 时写 `data-astryx-reduced-motion` + 私有变量 | 未实现。官方 0.7.17 的 `resolveKnobs` 恒返回 `'system'`，该分支在本版本不可达，**无行为差异**；读取侧 `motion/themeReducesMotion.ts` 已就绪 | ✅（等价） |
| Reader text size（iOS Dynamic Type） | 探测 `font: -apple-system-body`，在 adopted stylesheet 里缩放字体令牌 | 未移植（偏差 8） | ⚠️ |
| `THEME_LAYER_ORDER` | `@layer reset, astryx-base, astryx-theme;` | 同字符串，导出同名常量 | ✅ |
| 主题 CSS 作用域 | `@scope ([data-astryx-theme="name"]) to ([data-astryx-theme])` | 同左（生成器逐字对齐） | ✅ |

> 与 vendor 主题 CSS 的契约：主题表的 `@scope` 依赖容器/根上的 `data-astryx-theme="<slug>"`。
> 本实现已保证根 Theme 写 `<html data-astryx-theme>`、容器写 `data-astryx-theme`，因此 7 套 vendor 主题
> （neutral/butter/chocolate/gothic/matcha/stone/y2k）的 CSS 可直接生效，且 `mode` 输出 `color-scheme`
> 让 `light-dark()` 令牌按预期选边。

## 2. 已实现 API 清单

公开（`packages/core/src/theme/index.ts` 与官方 barrel 对齐，标 ✂ 者官方有而本版未移植）：

- 组件：`Theme`、`MediaTheme`（`mode: 'dark'|'light'|'auto'|'off'`，`auto` 语义裁剪）
- `defineTheme`、`isDefinedTheme`、`tokenDefaults`
- `generateThemeCSS`、`generateOnMediaCSS`（空实现）、`generateAdaptationCSS`（空实现）、
  `generateThemeRules`、`generateThemeRulesSplit`、`THEME_LAYER_ORDER`、类型 `ThemeCSSOutput`/`ThemeRulesSplit`
- `registerTheme`、`getRegisteredTheme`、`getRegisteredThemes`、`resetThemes`
- 类型：`DefineThemeInput`、`DefinedTheme`、`ResolvedDefinedTheme`、`CoreTokenName`、`TokenName`、`TokenValue`、
  `ComponentStyleMap`、`StyleBlock`、`StyleOverrides`、`ThemePalette`
- 域令牌：`syntaxTokenDefaults`、`domainTokenDefaults`、`dataTokenDefaults` 及 `SyntaxTokenName`/`DomainTokenName`/`DataTokenName`
- 令牌表/变量：`colorDefaults`、`spacingDefaults`、`sizeDefaults`、`borderDefaults`、`focusDefaults`、
  `radiusDefaults`、`shadowDefaults`、`durationDefaults`、`easeDefaults`、`typographyDefaults`、
  `textSizeDefaults`、`fontWeightDefaults`、`typeScaleDefaults` 及其 `*Vars` 与 `*VarName` 类型
- hooks：`useTheme`、`useThemeName`、`useThemeDefinition`、类型 `UseThemeReturn`/`ThemeContextValue`；
  上下文 key `ThemeContextKey`（别名 `ThemeContext`，API 命名对齐）
- 令牌工具：`resolveThemeToken`、`resolveThemeTokens`、`tokenVar`、`tokenVars` 及选项类型
- 类型：`ThemeMode`、`FontWeight`、`TypographyConfig`、`TypographyRole`、`HeadingTag`

✂ 未从 barrel 导出（官方有）：syntax 主题 API（`defineSyntaxTheme`/`SyntaxTheme`/`useSyntaxTheme`/`SyntaxThemeDefinition` 等）、
`expandTypeScale`/`expandRadiusScale`/`expandColorScale`/`expandMotionScale`、themeAdaptations 系列、
themeMotion 类型、Indicator 类型、`TextType`/`TextColor`/`TextSize`/`TextWeight` 等 Text 排版类型、`TextColorMap`
（属 Text 组件）、`ThemeProps`（官方 barrel 亦不导出；且与 `utils/ThemeProps` 冲突）。

## 3. 裁剪清单与影响（重点）

| # | 裁剪项 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | `defineTheme` 的 `typography` | 依赖 `expandTypeScale`/`uikitTypography`/`resolveThemeValues`（字体族/字号阶梯/权重生成，约 1.5k 行） | 传 `typography` 会**显式抛错**（不静默）；自定义主题不能生成排版令牌，需要直接写 `--font-*`/`--text-*`/`--font-size-*` 令牌或使用已构建主题 |
| 2 | `defineTheme` 的 `color`（HCT 色阶） | 依赖 `palette`/`hct`/`statusColor`/`contrast`/`expandColorScale` 等 >3k 行音色数学 | 传 `color` 显式抛错；自定义品牌色请直接覆盖 `--color-*` 令牌（官方文档同款 `tokens` 用法） |
| 3 | `defineTheme` 的 `radius` | 依赖 `expandRadiusScale`（半径尺度生成） | 显式抛错；请直接用 `tokens` 覆盖 `--radius-*` |
| 3b | `defineTheme` 的 `motion` | **W10 已移植**：`theme/themeMotion.ts`（tempo 夹取 0.75–1.5、character、`MotionScaleConfig` 展开、duration 令牌生成、`--_astryx-motion-tempo`、`--_astryx-pre-tempo-duration-*`；`resolveThemeMotion` 供 animator/服务端读取）。`reducedMotion:'always'` 未公开（官方同版本也恒 `'system'`）；`adaptations` 的 motion 规则仍在裁剪范围 | ✅ 已接线（defineTheme 接受 `motion`；显式 `tokens` 优先） |
| 4 | `defineTheme` 的 `syntax`、`icons`、`iconVariants`、`componentIcons`、`indicators` | 依赖语法主题/图标注册表（React 节点）/Indicator 类型 | 显式抛错；图标覆盖需在 Vue 组件层另行实现 |
| 5 | `defineTheme` 的 `adaptations` + `generateAdaptationCSS` | `themeAdaptations.ts` 1172 行 + 规则编译 | 显式抛错；不生成 `@media/@container` 适配规则（vendor 主题 CSS 中的适配规则不受影响，它们是已编译 CSS） |
| 6 | `palette` 生成器 | `@astryxdesign/core/palette` 未移植 | `defineTheme` 只**消费** `themePalette()` 产物的形状（`{kind:'theme-palette', tokens, components}`），不运行生成器；仓库内暂无 `themePalette`，需由上游提供产物 |
| 7 | 状态角色的 HCT 派生（`statusRoleDerivation.ts`） | 依赖 `statusColor`/`contrast`/`hct`（颜色求解） | 主题只改 `--color-<status>` 填充色时，`--color-on-<status>`/`--color-text-<status>`/`--color-on-<status>-muted` 不会被**重新计算**；仍保留「来源令牌被覆盖 → 依赖角色在主题作用域内 `var(source)` 重声明」的别名机制（`--color-icon/border/text/on-*-muted`、`--duration-exit`、`--radius-chat`） |
| 8 | `generateOnMediaCSS`（MediaTheme 表面 CSS） | 含 dark-page/最近表面链等复杂条件 | 运行时 `defineTheme` 主题的 `<MediaTheme>` 只输出 `data-astryx-media` 属性，不会翻转令牌/`color-scheme`；**vendor 主题 CSS 已含官方编译好的 on-media 规则，使用已构建主题时行为正常** |
| 9 | `MediaTheme` 的 `mode="auto"` 测量 + `data-astryx-media-dark-page` | `useAutoMediaMode`/`MediaDarkPage` 依赖布局测量 | `auto` 恒用 `fallback`（SSR/首帧与官方一致）；不输出 dark-page 属性（vendor 主题 CSS 中 `light@dark-page` 分支不会命中该属性，但其余分支照常生效） |
| 10 | 颜色模式块中的 media-surface / dark-page 分支 | 生成器裁剪 | 根主题三分支（`data-theme` 强制模式、`html[data-astryx-scheme]`、`prefers-color-scheme`）逐字保留；媒体表面内的 `@light/@dark` 组件覆盖不生成 |
| 11 | Reader text size（`dynamicType.ts` 468 行） | 依赖 `font: -apple-system-body` 探测与 adopted stylesheet | 字体令牌不生成 `--_scaled-font-size-*` 链；页面不随 iOS Dynamic Type 缩放（视觉偏差仅限读者字号场景） |
| 12 | `declarationBoundary.ts` 校验 | 628 行声明边界分析 | 非法声明不再被丢弃并 `console.warn`；合法主题输出不受影响 |
| 13 | `assertNoTokenCycles`（localTokens 循环检测） | localTokens 契约裁剪 | 循环引用的 localTokens 不报错（浏览器 CSS 会保持字面 `var()`） |
| 14 | `useRootScheme` 页面根 `color-scheme`/`<meta name="color-scheme">` 探测 | 依赖计算样式 + MutationObserver 链 | system Theme 下 `useTheme().mode` 按 OS 偏好解析，而非宿主声明的页面 scheme；`<html data-astryx-scheme>` 在 system 根下不写（reset.css 下官方通常也为 null） |
| 15 | `ThemeSourceContext`（跨 React root 跟随，toast fallback viewport） | React root 概念在 Vue 不存在 | 未导出；Vue 无跨 root 订阅场景 |
| 16 | `TextColorMap`/`TextType`/`TextColor` 等 Text 类型 | 依赖 Text 组件模块增强 | 主题 barrel 不导出，使用 Text 组件自身的类型 |
| 17 | 官方 `Theme.tsx` 的 `warnNotATheme` 文案 | 仅诊断 | 语义等价（每类非主题值警告一次，提示 `mode="..."`） |

### 不属于「裁剪」的已知差异（全局 ADR 已登记，不重复）

- 无 StyleX 原子类：Theme 容器与 MediaTheme 的样式用内部稳定类表达（`parity:dom` 忽略内部类）。
- `useTheme()` 的 Vue 形态：返回带 getter 的响应式对象（`theme.mode` 为当前值，
  `theme.token(...)` / `theme.tokens` 与 React 版同形）；`useThemeName()` / `useThemeDefinition()`
  返回 `ComputedRef`（Vue 惯用；需 `.value`）。上下文用 `InjectionKey`（`ThemeContextKey`）替代 React context。
- 样式注入时机：React `useInsertionEffect`（绘制前）→ Vue `onMounted`（首次绘制后）。SSR 都**不**注入，
  官方文档同样建议生产环境用已构建主题避免该闪烁。

## 4. 未覆盖 / 后续

- `parity:css` / `parity:dom` **未跑**：主题引擎不是普通组件，`scripts/parity/*` 目前也尚未落地；
  本报告的 CSS 一致性由 `generateThemeRules.test.ts` 的精确字符串断言（对齐官方源码逻辑）保证。
  后续可补：直接从官方 `dist/theme.css` 抽取一份 built 主题，与我们的 `defineTheme` 等价输入逐字 diff。
- 视觉/截图验证未跑（无 playground 截图流程）。
- 建议后续波次按优先级补：① typography 生成（自定义主题最常用）；② `generateOnMediaCSS`（MediaTheme 运行时主题）；
  ③ status role 派生（品牌状态色）；④ adaptation 编译（响应式主题）；⑤ `palette` 包。
- 去重建议：`color.ts` 与 `parseStyleKey` 目前是主题目录内的私有实现（本代理写入范围限制），
  `utils/color.ts` / `utils/parseStyleKey.ts` 落地后应改为复用共享实现，避免两份。

## 5. 验收结果（本波次）

```bash
export PATH="$PWD/.tools/node/bin:$PATH"
node $PNPM typecheck
node_modules/.bin/vitest run theme
```

| 检查 | 结果 |
| --- | --- |
| `vitest run theme` | ✅ 4 文件 / **67 用例** 全通过（tokens 12、defineTheme 21、generateThemeRules 15、Theme 19） |
| `vue-tsc -p packages/core/tsconfig.json`（本人范围） | ✅ `src/theme/` **0 error**；全量仍存在其它代理文件的既有错误（`components/Text/Text.test.ts`、`Heading/Heading.test.ts`、`Kbd/Kbd.test.ts`），非本代理范围 |
| 全量 `vitest run`（最近一次） | ✅ 30 文件 / 323 用例全通过 |
| `parity:css` / `parity:dom` | **N/A**：主题引擎不是 `components/<Name>` 组件，harness 报「指定的组件均不存在: Theme」（exit 2）。CSS 一致性改由生成器精确字符串断言 + vendor CSS 契约用例保证（见 §4） |
| vendor 主题 CSS 契约 | ✅ `Theme.test.ts` 读取 `packages/theme-neutral/src/theme.css`，断言 `@scope ([data-astryx-theme="neutral"]) to ([data-astryx-theme])` 与 Theme 输出的 `data-astryx-theme="neutral"` 对齐 |

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。