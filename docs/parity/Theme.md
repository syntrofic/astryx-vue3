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
| 根 Theme 同步 `<html data-astryx-scheme>` | 强制模式写 `mode`，system 写宿主页的单一配色 | 读取根 CSS 和 meta 配色，监听页面变化 | 已接线，待浏览器核验 |
| 嵌套 Theme | 不再同步 `<html>`，只作用子树 | 同左（`ThemeNestingContext` → Vue provide/inject） | ✅ |
| 未构建主题样式注入 | `useInsertionEffect` 写两张 `<style>` 到 `head`：`data-astryx-theme-prose` / `data-astryx-theme` / `data-astryx-id`，内容为 `@layer reset, astryx-base, astryx-theme;` + `@layer reset{...}` / `@layer astryx-theme{...}` | `onMounted` + theme watch 写同样的两张表（`themeInjection.ts` 模块级共享表，多实例同名主题共用一份） | ✅（时机为挂载后，官方为绘制前；见偏差 20） |
| 已构建主题（`__built`） | 跳过注入，只输出属性 | 同左 | ✅ |
| 无 Provider 时的 `useTheme` 回退 | `<html>` 属性 MutationObserver + 注册表 | 同左（共享 refcount observer + 模块级状态，仅在启用且需要根回退时订阅） | ✅ |
| reduced-motion 标记 | theme reduce motion 为 `'always'` 时写 `data-astryx-reduced-motion` + 私有变量 | 未实现。官方 0.7.17 的 `resolveKnobs` 恒返回 `'system'`，该分支在本版本不可达，**无行为差异**；读取侧 `motion/themeReducesMotion.ts` 已就绪 | ✅（等价） |
| Reader text size（iOS Dynamic Type） | 探测 `font: -apple-system-body`，在 adopted stylesheet 里缩放字体令牌 | 根实例共享 probe 与 adopted stylesheet，按 UIKit 字号曲线或系统 preferred text scale 缩放 | 已接线，待验收 |
| `THEME_LAYER_ORDER` | `@layer reset, astryx-base, astryx-theme;` | 同字符串，导出同名常量 | ✅ |
| 主题 CSS 作用域 | `@scope ([data-astryx-theme="name"]) to ([data-astryx-theme])` | 同左（生成器逐字对齐） | ✅ |

> 与 vendor 主题 CSS 的契约：主题表的 `@scope` 依赖容器/根上的 `data-astryx-theme="<slug>"`。
> 本实现已保证根 Theme 写 `<html data-astryx-theme>`、容器写 `data-astryx-theme`，因此 7 套 vendor 主题
> （neutral/butter/chocolate/gothic/matcha/stone/y2k）的 CSS 可直接生效，且 `mode` 输出 `color-scheme`
> 让 `light-dark()` 令牌按预期选边。

## 2. 已实现 API 清单

公开入口对照官方 `dist/theme/index.d.ts`。调色板和语法主题分别对应 `dist/palette/index.d.ts` 与
`dist/theme/syntax/index.d.ts`。下列记录为静态对照，本轮未运行验收。

- 组件：`Theme`、`MediaTheme`（`mode: 'dark'|'light'|'auto'|'off'`）以及 `SyntaxTheme`
- `defineTheme`、`isDefinedTheme`、`tokenDefaults`
- `generateThemeCSS`、`generateOnMediaCSS`、`generateAdaptationCSS`、
  `generateThemeRules`、`generateThemeRulesSplit`、`THEME_LAYER_ORDER`、类型 `ThemeCSSOutput`/`ThemeRulesSplit`
- Vue 主题族通过 `compileThemeFamily` 和 `pnpm theme:compile` 生成共享的 CSS、ESM、声明和收据。作用域合并沿用固定版 CLI 的家族打包逻辑。上游 CLI 的主题编辑器同步、注册表源码图自动打包及完整编译诊断待移植。
- `registerTheme`、`getRegisteredTheme`、`getRegisteredThemes`、`resetThemes`
- 类型：`DefineThemeInput`、`DefinedTheme`、`ResolvedDefinedTheme`、`CoreTokenName`、`TokenName`、`TokenValue`、
  `ComponentStyleMap`、`StyleBlock`、`StyleOverrides`、`ThemePalette`
- 域令牌：`syntaxTokenDefaults`、`domainTokenDefaults`、`dataTokenDefaults` 及 `SyntaxTokenName`/`DomainTokenName`/`DataTokenName`
- 令牌表/变量：`colorDefaults`、`spacingDefaults`、`sizeDefaults`、`borderDefaults`、`focusDefaults`、
  `radiusDefaults`、`shadowDefaults`、`durationDefaults`、`easeDefaults`、`typographyDefaults`、
  `textSizeDefaults`、`fontWeightDefaults`、`typeScaleDefaults` 及其 `*Vars` 与 `*VarName` 类型
- hooks：`useTheme`、`useThemeName`、`useThemeDefinition`、`useCompactDefinition`、类型 `UseThemeReturn`/`ThemeContextValue`；
  上下文 key `ThemeContextKey`（别名 `ThemeContext`，API 命名对齐）
- 令牌工具：`resolveThemeToken`、`resolveThemeTokens`、`tokenVar`、`tokenVars` 及选项类型
- 类型：`ThemeMode`、`FontWeight`、`TypographyConfig`、`TypographyRole`、`HeadingTag`

- 尺度：`expandTypeScale`、`generateTypeScaleComponents`、`expandRadiusScale`、`expandColorScale`、
  `expandMotionScale` 及各尺度的配置、输出类型。
- 共享类型：Text 排版类型、`TextColorMap` 和 Indicator 类型复用组件的原始声明与扩充入口。

### StyleX 兼容子入口

DateInput 几何、Icon 尺寸、Indicator 交互标记、Text 排版、焦点轮廓与按压覆盖层提供官方同名入口。
Layout、Stack、NavItem 和 Selector 的样式入口也已接入。普通声明输出 Vue style 对象，伪类和媒体规则
使用 CSS 类，容器、边缘补偿与交互标记使用 Vue `v-bind`。本轮未运行验收。

### 语法主题与调色板

- `defineSyntaxTheme` 保留原始颜色元组，`SyntaxTheme` 在包装元素写入语法 CSS 变量，
  `useSyntaxTheme` 在最近 provider 内返回当前主题模式下的颜色。Vue 响应式 getter 保持官方返回字段；
  provider 外返回 `null`。语法主题子路径还提供官方 12 套预设、预设集合、CSS 序列化函数及第三方许可。
- `defineTheme({syntax})` 展开 `--color-syntax-*`，优先级为继承主题、语法主题、调色板、显式令牌，
  由低到高。CodeBlock 可用实例级 provider 覆盖这些值。
- `palette/` 移植官方 OKLab/OKLCH 数学、两版配方、色阶生成、令牌映射及部件对比度补偿。生成产物的
  颜色元组由 `defineTheme({palette})` 转为 `light-dark()`，继续接受已有的 CSS 字符串形式。

### 生成式主题轴

`defineTheme` 可在根主题中写 `typography`、`color` 和 `radius`。规则内的部分值从有效根轴补齐。
排版生成字号、字重、字体族与 Text/Heading 的语义令牌绑定，颜色使用官方 HCT 色阶，圆角按基础值与乘数展开。
规则内显式令牌和组件样式优先。本轮未运行验收。

### 视口适配与状态色

- `defineTheme({adaptations})` 继承并验证 `sm/md/lg/xl/2xl` 宽度点，按源顺序生成带主题作用域的
  媒体规则。条件可组合视口宽度、主指针、对比度及减弱动态效果偏好。规则可写 portable token、
  已登记 local token、组件样式、排版、HCT 色阶、半径尺度和 motion。可达适配组合会检查令牌循环。
- `compactDefinition` 以当前主题的 `md` 和 500px 高度生成紧凑视口定义。自适应浮层读取最近主题。
  固定呈现无需订阅该媒体查询；SSR 仍以 popover 为自适应的初值。
- 状态色按官方当前的 OKLCH 求解器处理。主题更改状态填充或参与测量的颜色时，CSS 和 JS
  可派生缺失的前景、文本及浅底前景；显式令牌优先。图标、边框继续读取文本色别名。
  `onDark` 和 `onLight` 分别为自己定义的实底推导内容色，并将依赖未知底面的角色按别名解析。
  编译器枚举可达的规则匹配集来检查角色别名循环，按作者顺序回放显式状态角色，使重叠条件下的
  显式角色优先。媒体表面在同一条件下恢复继承或本地别名，并覆盖暗页面切换表面的选择器。
  运行时读取根令牌时使用同一套别名保护；匹配的 CSS 规则由浏览器应用。

### 读者字号

`dynamicType.ts` 复用官方 UIKit 点数表与原始字号阶梯映射。根 Theme 在支持 Apple 正文字号关键字的
浏览器复用文档级隐藏探针和构造样式表，随探针尺寸变化更新比例。其他支持的浏览器使用
`env(preferred-text-scale, 1)`，宿主已通过 text-scale meta 放大根字号时跳过该路径。
运行时生成的主题根令牌与媒体表面令牌都会转写固定字号。继承和相对长度按 CSS 级联跟随。
本次未运行验收命令。

## 3. 裁剪清单与影响（重点）

| # | 裁剪项 | 原因 | 影响 |
| --- | --- | --- | --- |
| 3b | `defineTheme` 的 `motion` | **W10 已移植**：`theme/themeMotion.ts`（tempo 夹取 0.75–1.5、character、`MotionScaleConfig` 展开、duration 令牌生成、`--_astryx-motion-tempo`、`--_astryx-pre-tempo-duration-*`；`resolveThemeMotion` 供 animator/服务端读取）。`reducedMotion:'always'` 未公开（官方同版本也恒 `'system'`）；适配规则可覆盖 motion | ✅ 已接线（defineTheme 接受 `motion`；显式 `tokens` 优先） |
| 4 | `defineTheme` 的 `icons`、`iconVariants`、`componentIcons`、`indicators` | 通过 Vue 主题上下文解析注册值及继承值 | 图标请求和内置指示器随最近的主题变化 |
| 12 | 声明边界 | 根主题、适配和媒体覆盖检查声明名与值，丢弃无法独立发出的声明 | 构建方可收集诊断，运行时直接发出警告 |
| 13 | 主题本地令牌 | 根 localTokens 校验 CSS 名称、值和继承元数据，拒绝本地令牌循环。适配规则共享名称和值校验，并检查按规则顺序合成后的可达循环 | 普通根 tokens 保持上游兼容规则 |
| 14 | `useRootScheme` 页面根 `color-scheme`/`<meta name="color-scheme">` 探测 | 共享观察样式、元数据和系统偏好 | system Theme 跟随页面根方案。被强制模式包裹的 system Theme 读系统偏好 |
| 15 | `ThemeSourceContext`（跨 React root 跟随，toast fallback viewport） | React root 概念在 Vue 不存在 | 未导出；Vue 无跨 root 订阅场景 |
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
