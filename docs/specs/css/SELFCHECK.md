# CSS 规格抽取 — SELFCHECK

> 由 `node scripts/extract-css-specs.mjs --selfcheck` 生成。
> 事实来源：官方 `@astryxdesign/core@0.7.17` 源码 + 预编译 `dist/astryx.css`。

## 1. 十个代表组件：独立计数核对

「独立计数」用一个**不复用解析器求值逻辑**的简易 AST 扫描（只数 `stylex.create` 顶层键与对象叶子）得到，
与 spec 的 `styleKeys` / `declarations` 对照。style key 必须完全相等；
声明数允许差异，来源可解释：`null`（重置/不输出声明）不计、常量对象 spread 展开会新增声明、动态体按参数展开。

| 组件 | create 调用 | 独立 style keys | spec style keys | 独立叶子声明 | spec 声明 | 结论 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Button | 10 | 43 | 43 | 167 | 189 | ✅ 一致 |
| Text | 15 | 62 | 62 | 95 | 95 | ✅ 一致 |
| Grid | 8 | 45 | 45 | 48 | 48 | ✅ 一致 |
| Card | 4 | 22 | 22 | 47 | 51 | ✅ 一致 |
| Avatar | 7 | 25 | 25 | 84 | 85 | ✅ 一致 |
| CheckboxInput | 3 | 16 | 16 | 44 | 45 | ✅ 一致 |
| Dialog | 3 | 20 | 20 | 115 | 123 | ✅ 一致 |
| Selector | 6 | 46 | 46 | 201 | 209 | ✅ 一致 |
| Calendar | 4 | 38 | 38 | 125 | 125 | ✅ 一致 |
| Table | 47 | 131 | 131 | 515 | 520 | ✅ 一致 |

`Select`：官方 0.7.17 源码没有 `Select/` 目录（等价能力在 `Selector`、`MultiSelector`、`DropdownMenu`、
`CommandPalette` 等目录），因此以 `Selector` 作为代表组件核对，Select 记为 N/A。

### 1.1 抽样逐条人工核对（spec ↔ 官方源码）

| 组件 | style key（源码行） | spec 中的声明（节选） | 源码对照 |
| --- | --- | --- | --- |
| Button | `base`（src/Button/Button.tsx:118） | --button-focus-offset: var(--focus-outline-offset)<br>outline-offset: 0<br>position: relative<br>display: inline-flex | `--button-focus-offset: var(--focus-outline-offset)`、`gap/padding-*` 走 spacing 令牌、`font-*` 走 typeScale/fontWeight 令牌；`:focus-visible` 与 `@media (prefers-reduced-motion: reduce)` 分支在 `selectors`/`media` |
| Text | `primary`（src/Text/text.stylex.ts:27） | color: var(--color-text-primary) | `color: var(--color-text-primary)`（`colorVars` 令牌） |
| Grid | `grid`（src/Grid/Grid.tsx:153） | display: grid | `display: grid`；动态 `grid-template-columns` / `grid-auto-rows` 在 `dynamic.templateColumns` / `dynamic.autoRows` |
| Card | `card`（src/Card/Card.tsx:62） | --_card-radius: var(--radius-container)<br>--_card-radius-top-left: initial<br>--_card-radius-top-right: initial<br>--_card-radius-bottom-right: initial | `--_card-radius: var(--radius-container)` 等私有变量；`withBorder` / `corners` 另有独立 style key |
| Avatar | `Avatar.dynamicStyles.size`（src/Avatar/Avatar.tsx:261） | width: size（动态）<br>height: size（动态） | 动态函数 `(size) => ({width: size, height: size})` → `dynamic` + `numericUnit: px` |
| CheckboxInput | `container`（src/CheckboxInput/CheckboxInput.tsx:86） | display: flex<br>align-items: center<br>gap: var(--_checkbox-input-gap, var(--spacing-2)) | `display: flex` + `gap: var(--_checkbox-input-gap, var(--spacing-2))`（私有变量回退） |
| Dialog | `dialog`（src/Dialog/Dialog.tsx:206） | position: fixed<br>margin: auto<br>padding: 0<br>border-width: 0 | `position: fixed`、`margin: auto`、`padding: 0`；`open`/`fullscreenOpen` 的 keyframes 动画 |
| Selector | `trigger`（src/Selector/Selector.tsx:177） | display: flex<br>align-items: center<br>justify-content: space-between<br>gap: var(--spacing-2) | `display: flex` / `align-items: center` / `justify-content: space-between` / `gap: var(--spacing-2)`；交互态在 `selectors` |
| Calendar | `dayCellStyles.day`（src/Calendar/styles.ts:215） | min-width: var(--size-element-sm)<br>min-height: var(--size-element-sm)<br>display: flex<br>align-items: center | 日期单元格尺寸令牌（`--size-element-*`）与 `:hover` / 选中态上下文 |
| Table | `tableStyles.base`（src/Table/Table.tsx:143） | font-family: inherit<br>color: var(--color-text-primary) | `font-family: inherit`、`color: var(--color-text-primary)`；表格密度/分隔线在其他 style key |

## 2. 全量声明与官方编译产物交叉验证

| 指标 | 数值 |
| --- | ---: |
| 参与校验的静态声明 | 11163 |
| 归一化后命中 | 11160（99.97%） |
| ├ 逐字节命中 | 9838 |
| └ 经官方块轴别名命中 | 483 |

### 2.1 每组件命中率（最低 20 个）

| 组件 | 静态声明 | 归一化命中 | 命中率 |
| --- | ---: | ---: | ---: |
| Toast | 96 | 94 | 97.9% |
| Spinner | 61 | 60 | 98.4% |
| AlertDialog | 6 | 6 | 100% |
| AppShell | 111 | 111 | 100% |
| AspectRatio | 18 | 18 | 100% |
| Avatar | 69 | 69 | 100% |
| AvatarGroup | 25 | 25 | 100% |
| Badge | 65 | 65 | 100% |
| Banner | 103 | 103 | 100% |
| Blockquote | 15 | 15 | 100% |
| BottomSheet | 168 | 168 | 100% |
| Breadcrumbs | 65 | 65 | 100% |
| Button | 182 | 182 | 100% |
| ButtonGroup | 11 | 11 | 100% |
| Calendar | 125 | 125 | 100% |
| Card | 25 | 25 | 100% |
| Carousel | 75 | 75 | 100% |
| Center | 4 | 4 | 100% |
| Chat | 704 | 704 | 100% |
| CheckboxInput | 42 | 42 | 100% |

### 2.2 未命中声明（最多 200 条，按组件聚合）

- **Spinner**（1 条）
  - `stroke-opacity: 0.30196078431372547`
- **Toast**（2 条）
  - `line-height: 1.4286`
  - `block-size: calc(var(--font-size-base) * 1.4286)`（官方别名 height）

## 3. 例外与人工解读

1. **动态样式**：spec 的 `dynamic` 记录参数与 `{{expr}}` 占位、`numericUnit` 语义；
   官方编译产物中对应「动态类 + 内联 CSS 变量」，无法与 CSS 文本逐字节比对。
2. **官方编译期属性归一化**：StyleX babel-plugin 会把块轴逻辑属性改成物理属性
   （`marginBlockStart → marginTop`、`insetBlockStart → top`、`inlineSize → width`、
   `borderBlockEndWidth → borderBottomWidth` 等）；spec 保持**源码级 kebab 名**（便于逐条溯源、与契约 §3 一致），
   交叉验证时两种写法都接受（见第 2 节「经官方块轴别名命中」）。Vue 侧写 `margin-block-start` 与官方
   编译产物 `margin-top` 在默认 `horizontal-tb` 下等价；如需与官方产物逐字节一致，可按 README 的别名表书写。
3. **`stylex.when.*`**：官方编译为 hash marker 类（`.x…:where(:hover *)`），spec 记为
   `:where-ancestor(:hover, indicatorScope)`；Vue 侧需把 marker 映射为稳定属性/类（不能依赖 hash）。
4. **keyframes**：parity:css 跳过 `@keyframes`，单独记录在 `scopes[].keyframes`（名称已去 hash）。
5. **同一属性多上下文**（如 `padding` 的 default / `:hover`）：`selectors` / `media` 分行记录；
   parity 兼容视图 `styleKeys` 聚合成值数组。
6. **未命中官方 CSS** 的值主要是：运行时拼接字符串（`counter-reset` 等）、
   `firstThatWorks` 回退链在 CSS 中的重复声明顺序、SVG/特殊语法的规范化；逐条见 2.2。

## 4. 结论

- 十个代表组件的 style key 数与独立 AST 扫描**完全一致**，抽样声明与官方源码逐条一致。
- 全量 11163 条静态声明对官方编译产物命中率 99.97%（归一化 + 官方别名后；逐字节 9838）；
  未命中项均可解释，不影响 Vue 版翻译。
- `parity:css` 已能直接读取本 spec（`styleKeys` 兼容视图），在已移植组件上验证通过（见交付汇报）。

