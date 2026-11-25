# 设计令牌地图（Token Map）

> 目标：Vue 版组件使用的每一个 `var(--token)` 都能在官方资产里找到确切定义，且换主题时行为与官方一致。

## 1. 令牌的三个来源（全部来自官方，逐字节或编译产物抽取）

| 文件 | 内容 | 数量（0.7.17 实测） | 来源 |
| --- | --- | --- | --- |
| `packages/core/src/styles/reset.css` | 官方 reset（`@layer reset`） | 410 行 | `@astryxdesign/core` **逐字节** vendor |
| `packages/core/src/styles/tokens.css` | **基础令牌默认值** + `@property` 注册（`@layer astryx-base`） | **269 个令牌 + 61 个 @property** | 官方 `dist/astryx.css` 中 `:root` 块与 `@property` 自动抽取（`scripts/extract-base-styles.mjs`） |
| `packages/theme-<slug>/src/theme.css` | 主题覆盖（颜色/字阶/圆角等，`@layer astryx-theme` + `@scope`） | 每套 199–214 个唯一变量（7 套） | 官方 `@astryxdesign/theme-<slug>` **逐字节** vendor |
| `packages/theme-<slug>/src/fonts.css` + `fonts/` | 主题字体（woff2 + 许可） | 246 个 `url()` 引用，0 缺失 | 官方主题包 **逐字节** vendor |

三者合起来共 **314 个唯一 CSS 变量**（`tokens.css` 269 ∪ `theme-neutral` 222 − 177 重叠）。

### 为什么需要单独抽 `tokens.css`？

官方把令牌默认值编译进核心包 `astryx.css` 的 `:root`（StyleX `defineVars`），而**主题包只覆盖其中的一个子集**
（颜色、字阶等；`--spacing-*`、`--size-element-*`、`--border-width`、`--shadow-*`、`--duration-*` 等默认值仅在 core 里）。
若只 vendor 主题 CSS，组件会引用到未定义变量。因此 `tokens.css` 从官方 core 预构建 CSS 中抽取，保证数值来源唯一。

## 2. 令牌族（families）

| 族 | 示例令牌 | 说明 |
| --- | --- | --- |
| 语义颜色 | `--color-accent`、`--color-background-surface`、`--color-text-primary`、`--color-border-emphasized` | 绝大多数是 `light-dark(...)`，需 `color-scheme` 生效（`Theme` 组件负责） |
| 状态色 | `--color-success` / `--color-on-success` / `--color-border-info` … | info / success / warning / error 四态，含 `-inverted`、`-muted` 变体 |
| 调色板背景 | `--color-background-blue|gray|green|…`、`--color-border-<color>` | 卡片/Badge/Banner 等主题面 |
| 数据可视化 | `--color-data-categorical-<color>`、`--color-data-<ramp>-1..5`、`--color-data-neutral` | 图表系列与热力阶梯 |
| 语法高亮 | `--color-syntax-*`（见官方 tokens.stylex.ts） | CodeBlock / Markdown |
| 间距 | `--spacing-0`、`--spacing-0-5`、`--spacing-1` … `--spacing-12` | `SpacingStep` 组件 prop 的映射目标 |
| 尺寸 | `--size-element-sm|md|lg`、`--size-icon-*` | 控件高度/图标尺寸 |
| 边框/聚焦 | `--border-width`、`--focus-ring-*`、`--focus-offset` | |
| 圆角 | `--radius-inner|element|container|page|full` | |
| 阴影 | `--shadow-low|med|high` | 组件 elevation prop 的映射目标 |
| 字体 | `--font-family-body|heading|code`、`--font-weight-*`、`--text-heading-1-size` … `--text-body-*`、`--text-supporting-*` | |
| 动效 | `--duration-*`、`--ease-*`、`--astryx-press-alpha` | 过渡/按压反馈 |
| 布局 | `--layout-content-max-width`、`--container-padding*`（由组件在运行时注入） | 见各组件 |

## 3. 使用规则（组件侧）

1. 颜色/间距/尺寸/圆角/阴影/字阶**一律** `var(--token)`，禁止硬编码（官方源码里偶有的硬编码照抄，如 `border-radius: 50%`）。
2. 组件 prop 是**语义步进**（`gap={4}` → `--spacing-4`），不是原始 CSS 值；映射表见 `docs/02-porting-conventions.md` 与各组件 README。
3. **运行时变量**（组件注入的 `--astryx-*` / 官方内部 `--_*`、`--x*`）**不是令牌**，不参与主题；命名与形态镜像官方（ADR-4）。
4. 消费者自定义入口（如 Link 的 `--link-hover-color`、Card 的 padding 变量）保留官方名字与回退值，作为公开定制面。

## 4. 导入顺序（消费者）

```css
@import '@syntrofic/core/reset.css';        /* @layer reset */
@import '@syntrofic/core/tokens.css';       /* @layer astryx-base —— 令牌默认值 */
/* 组件样式（构建产物，同属 astryx-base） */
@import '@syntrofic/theme-neutral/theme.css'; /* @layer astryx-theme —— 主题覆盖 */
@import '@syntrofic/theme-neutral/fonts.css'; /* 字体 */
```

层顺序 `reset → astryx-base → astryx-theme` 由每张表自行注册，导入顺序不敏感；**消费者无层 CSS 永远胜出**。
主题覆盖生效前提：`Theme` 组件在容器上输出 `data-astryx-theme="<slug>"`（官方主题 CSS 用 `@scope` 限定）。

## 5. 校验

```bash
node scripts/extract-base-styles.mjs --check          # tokens.css 与官方 astryx.css 一致（不写入）
node scripts/vendor-theme.mjs --check                 # 主题 CSS 281 个文件 sha256 一致
node scripts/extract-base-styles.mjs --check --audit  # 组件引用的 var(--x) 是否都有定义（也不写入）
```

`--audit` 当前结果（2026-11-24，Wave 9 快照）：组件引用 **692** 个 CSS 变量，未定义 **445** 个。构成：

| 类别 | 数量 | 说明 |
| --- | ---: | --- |
| `--_*` 内部运行时变量 | 213 | 官方组件在运行时写入的私有变量（如 `--_avatar-radius`、`--_button-fill`、`--_toast-swipe-y`），不是令牌 |
| `--astryx-*` 组件运行时变量 | 172 | Vue 版/官方同款运行时变量（如 `--astryx-aspect-ratio`、`--astryx-table-overflow-x`），ADR-4 形态 |
| 其它 | 60 | 组件级自定义钩子（`--tree-list-indent`、`--spinner-color`、`--layout-content-width` 等官方同款）+ 模板插值伪影（`--color-`、`--container-padding-` 等以 `-` 结尾的名字来自 `var(--color-${…})` 正则截断，不是真实缺口） |

**例外（需修，已登记）**：`--color-surface-raised` / `--radius-overlay` / `--shadow-overlay` 三个名字在官方
0.7.17 的任何资产（core 源码、`astryx.css`、7 套主题）中都不存在，却被 `DateRangeInput` /
`DateTimeInput` 的弹层样式引用（会静默失效为初始值）——不属于令牌缺口，是待修的组件级偏差，见
[09-known-gaps.md](09-known-gaps.md) G20。

> Wave 14 复核（2026-11-25）：`--check` 仍通过（269 令牌 / 61 `@property` 与官方一致）；`--audit` 随组件增加
> 变为 **705 个引用 / 458 个未定义**，构成与上表同一口径（绝大多数是 `--_*` / `--astryx-*` 组件运行时变量、
> 非全局令牌）；必修例外仍只有 G20 的 3 个名字。

## 6. 已知边界

- 数据可视化/语法域令牌在官方以独立模块（`domainTokens`）产出，已包含在抽取值中；图表组件移植时需复核。
- 官方 `theme.css` 里的 reset 块（h1-h6 等）作用域是 `[data-astryx-theme]`，由 `Theme` 提供，不在 `tokens.css` 内。
- 令牌值随官方版本升级变化：升级官方参考版本后必须重跑两个 vendor/extract 脚本并复核本文件数字。
