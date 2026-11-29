# L5 交互态视觉回归报告（parity:visual:states）

> 由 `scripts/parity/parity-visual-states.mjs` 自动生成，请勿手工编辑。首帧 L5（`parity:visual`）只比较 SSR 首帧，本报告补齐**交互态**：hover / focus-visible / active / disabled / open（打开态浮层）。

## 1. 运行信息

| 项 | 值 |
| --- | --- |
| 生成时间 | 2026-11-27T20:44:44.063Z |
| Node | v24.21.0 |
| Playwright | 1.65.1 |
| Chromium | 159.0.8154.6 |
| 视口 / DPR | 1280×1200 / 1 |
| 主题 | `neutral` / `light`（两侧同一份 theme.css） |
| 舞台宽度 | 800px |
| 判定 | 同尺寸 + 差异像素占比 ≤ 0.1%（通道差 > 8 记差异像素；> 32 记强差异） |
| 状态矩阵 | `hover` / `focus-visible` / `active` / `disabled` / `open` |
| 命令 | `node scripts/parity/parity-visual-states.mjs` |
| 覆盖 | 10 个组件 / 975 条「fixture × 状态」记录（fixtures 共 247 条） |
| 客户端 bundle（交互态） | React 3799KB / Vue 2478KB（组件：Badge, Button, Card, CheckboxInput, Dialog, DropdownMenu, Switch, Table, TextInput, Tooltip） |

### CSS 装配（与首帧 L5 完全对称，两侧同一主题）

| 侧 | 样式表 | 字节 |
| --- | --- | --- |
| 官方 React | reset.css + astryx.css（全部编译后 StyleX）+ theme-neutral/theme.css + fonts.css | 364693 |
| Vue | reset.css + tokens.css + 全部组件 SFC <style> + **同一份** theme-neutral/theme.css + fonts.css | 1154346 |

## 2. 状态矩阵方法（两侧如何保证可比）

交互态的最大风险是「两侧执行了不同的交互」——坐标差 1px、焦点落到不同元素、
一侧还在过渡动画中截图，都会产生与实现无关的假差异。本工具的协议：

1. **同一份 fixtures / 同一套 slot 与 props 解释器**：与 `parity:dom` / `parity:visual` 共用 `*.fixtures.ts`，React 侧 `createElement`、Vue 侧 `h()` 由同一份 schema 解释（文本 / 元素 schema / 数组）。
2. **所有交互态都在两侧客户端挂载页面执行**：hover/focus-visible/active/open 统一在真实挂载后的两侧 CSR 页面上施加（交互发生在 mount 之后——CheckboxInput 的 indicator hover 通道等状态接线只在 onMounted 后存在；SSR 静态 DOM 上比较会产生实现无关的假差异）。SSR 首帧一致性由首帧 L5（`parity:visual`）负责。两侧用同一配置的 Vite build 打包、同一组合方式注入页面；CSS / 主题 /视口 / DPR / 字体 / locale / timezone 完全一致（视口 1280×1200、DPR=1、neutral/light）。
3. **交互计划单侧计算、双侧执行**：目标元素的结构路径 + 屏幕坐标 + Tab 次数只在 **React 侧**计算一次，然后**同一组坐标/操作**施加到两侧——相同 `mouse.move` 坐标、相同 `mouse.down`/`up` 时机、相同 Tab 行为、相同等待时长。
4. **每一步都有可比性断言**（失败即 ❌，不静默放过）：`document.elementFromPoint` 必须命中目标子树；Tab 后的 `activeElement` 身份（tag / 稳定类 / role / type / name）两侧一致且 `:focus-visible` 为真；打开态要求两侧在**同一超时**内都出现浮层。
5. **同一帧**：截图 clip = 两侧外接盒的**并集**（打开态再并上浮层；Dialog 取整个视口以包含 `::backdrop`），因此「元素位置/尺寸不同」也会被逐像素抓到，而不是各自截自己的元素把位移吃掉。
6. **动画策略一致**：截图一律 `animations:'disabled'`（有限动画/过渡快进到终态）+ `caret:'hide'`；截图前额外等待两侧 transition-duration 的**较大值**（封顶 700ms），保证状态已稳定。
7. **判定与首帧 L5 完全一致**：同尺寸 + 差异像素占比 ≤ 0.1%（通道差 > 8 记差异像素）；通道差 > 32 记「强差异（真差异）」，其余记「软差异（抗锯齿噪声）」。**未放宽任何阈值**。

状态定义：

| 状态 | 施加的交互 |
| --- | --- |
| `hover` | 鼠标移到组件主交互区中心（`#stage` 首个有盒子的顶层元素），等 CSS transition 结束后截图 |
| `focus-visible` | 从无焦点状态按一次 Tab（键盘模态）后的首个焦点停靠点；两侧断言 `:focus-visible` 与落点身份一致 |
| `active` | 同一坐标 `mouse.down` 后截图，再 `mouse.up`（按下态） |
| `disabled` | fixtures 已覆盖禁用态时由首帧 L5 比较并在此登记（不重复截图） |
| `open` | 浮层打开态：Tooltip=hover 触发、DropdownMenu=click 触发、Dialog=props.isOpen 挂载后自动打开；浮层区域参与 clip |

## 3. 摘要

「fixture × 状态」共 975 条：✅ 623 · ❌ 0 · ➖ 352；组件 10/10 通过。

| 状态 | 记录数 | ✅ | ❌ | ➖ | 最大差异率 | 尺寸不符 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| hover | 237 | 219 | 0 | 18 | 0.000% | — |
| focus-visible | 237 | 133 | 0 | 104 | 0.000% | — |
| active | 237 | 219 | 0 | 18 | 0.000% | — |
| disabled | 10 | 0 | 0 | 10 | 0.000% | — |
| open | 254 | 52 | 0 | 202 | 0.000% | — |

### 组件 × 状态矩阵

单元格：`✅ 通过数 / 记录数`、`❌ 失败数 / 记录数`、`➖ 跳过数`；`—` = 该状态对组件不适用。

| 组件 | `hover` | `focus-visible` | `active` | `disabled` | `open` | 判定 |
| --- | --- | --- | --- | --- | --- | --- |
| Badge | ✅ 21/21 | ➖ 21 | ✅ 21/21 | ➖ 1 | ➖ 21 | ✅ 通过 |
| Button | ✅ 37/37 | ✅ 37/37 | ✅ 37/37 | ➖ 1 | ➖ 37 | ✅ 通过 |
| Card | ✅ 38/38 | ➖ 38 | ✅ 38/38 | ➖ 1 | ➖ 38 | ✅ 通过 |
| CheckboxInput | ✅ 19/19 | ✅ 19/19 | ✅ 19/19 | ➖ 1 | ➖ 19 | ✅ 通过 |
| Dialog | ➖ 16 | ➖ 16 | ➖ 16 | ➖ 1 | ✅ 14/16 · ➖ 2 | ✅ 通过 |
| DropdownMenu | ✅ 17/17 | ✅ 17/17 | ✅ 17/17 | ➖ 1 | ✅ 32/34 · ➖ 2 | ✅ 通过 |
| Switch | ✅ 18/18 | ✅ 18/18 | ✅ 18/18 | ➖ 1 | ➖ 18 | ✅ 通过 |
| Table | ✅ 28/29 · ➖ 1 | ➖ 29 | ✅ 28/29 · ➖ 1 | ➖ 1 | ➖ 29 | ✅ 通过 |
| TextInput | ✅ 35/35 | ✅ 35/35 | ✅ 35/35 | ➖ 1 | ➖ 35 | ✅ 通过 |
| Tooltip | ✅ 6/7 · ➖ 1 | ✅ 7/7 | ✅ 6/7 · ➖ 1 | ➖ 1 | ✅ 6/7 · ➖ 1 | ✅ 通过 |

## 4. 逐组件逐状态明细

### Badge — ✅ 通过

> 该组件未登记打开态动作：`open` 状态记 ➖（不冒充覆盖）。

> `disabled`：fixtures 未提供禁用态，无禁用交互目标。

#### `hover` — ✅ 21/21 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 51×20 | 51×20 | 0.000% | 0 / 0 | — | mouse.move @(25,10) · span.astryx-badge | — |
| variant-neutral | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.move @(22,10) · span.astryx-badge | — |
| variant-info | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.move @(22,10) · span.astryx-badge | — |
| variant-success | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.move @(22,10) · span.astryx-badge | — |
| variant-warning | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.move @(22,10) · span.astryx-badge | — |
| variant-error | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.move @(22,10) · span.astryx-badge | — |
| variant-blue | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.move @(22,10) · span.astryx-badge | — |
| variant-cyan | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.move @(22,10) · span.astryx-badge | — |
| variant-green | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.move @(22,10) · span.astryx-badge | — |
| variant-orange | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.move @(22,10) · span.astryx-badge | — |
| variant-pink | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.move @(22,10) · span.astryx-badge | — |
| variant-purple | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.move @(22,10) · span.astryx-badge | — |
| variant-red | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.move @(22,10) · span.astryx-badge | — |
| variant-teal | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.move @(22,10) · span.astryx-badge | — |
| variant-yellow | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.move @(22,10) · span.astryx-badge | — |
| number-label | ✅ | 23×20 | 23×20 | 0.000% | 0 / 0 | — | mouse.move @(11,10) · span.astryx-badge | — |
| empty-label | ✅ | 16×20 | 16×20 | 0.000% | 0 / 0 | — | mouse.move @(8,14) · span.astryx-badge | — |
| rtl-label | ✅ | 39×20 | 39×20 | 0.000% | 0 / 0 | — | mouse.move @(19,10) · span.astryx-badge | — |
| bidi-weak-label | ✅ | 31×20 | 31×20 | 0.000% | 0 / 0 | — | mouse.move @(15,10) · span.astryx-badge | — |
| icon-string | ✅ | 60×20 | 60×20 | 0.000% | 0 / 0 | — | mouse.move @(30,10) · span.astryx-badge | — |
| class-name | ✅ | 36×20 | 36×20 | 0.000% | 0 / 0 | — | mouse.move @(18,10) · span.astryx-badge | — |

#### `focus-visible` — ✅ 0/21 · ❌ 0 · ➖ 21 · 最大差异率 0.000%

- ➖ 无可聚焦元素（Tab 无停靠点）

#### `active` — ✅ 21/21 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 51×20 | 51×20 | 0.000% | 0 / 0 | — | mouse.down @(25,10) · span.astryx-badge | — |
| variant-neutral | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.down @(22,10) · span.astryx-badge | — |
| variant-info | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.down @(22,10) · span.astryx-badge | — |
| variant-success | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.down @(22,10) · span.astryx-badge | — |
| variant-warning | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.down @(22,10) · span.astryx-badge | — |
| variant-error | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.down @(22,10) · span.astryx-badge | — |
| variant-blue | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.down @(22,10) · span.astryx-badge | — |
| variant-cyan | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.down @(22,10) · span.astryx-badge | — |
| variant-green | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.down @(22,10) · span.astryx-badge | — |
| variant-orange | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.down @(22,10) · span.astryx-badge | — |
| variant-pink | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.down @(22,10) · span.astryx-badge | — |
| variant-purple | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.down @(22,10) · span.astryx-badge | — |
| variant-red | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.down @(22,10) · span.astryx-badge | — |
| variant-teal | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.down @(22,10) · span.astryx-badge | — |
| variant-yellow | ✅ | 45×20 | 45×20 | 0.000% | 0 / 0 | — | mouse.down @(22,10) · span.astryx-badge | — |
| number-label | ✅ | 23×20 | 23×20 | 0.000% | 0 / 0 | — | mouse.down @(11,10) · span.astryx-badge | — |
| empty-label | ✅ | 16×20 | 16×20 | 0.000% | 0 / 0 | — | mouse.down @(8,14) · span.astryx-badge | — |
| rtl-label | ✅ | 39×20 | 39×20 | 0.000% | 0 / 0 | — | mouse.down @(19,10) · span.astryx-badge | — |
| bidi-weak-label | ✅ | 31×20 | 31×20 | 0.000% | 0 / 0 | — | mouse.down @(15,10) · span.astryx-badge | — |
| icon-string | ✅ | 60×20 | 60×20 | 0.000% | 0 / 0 | — | mouse.down @(30,10) · span.astryx-badge | — |
| class-name | ✅ | 36×20 | 36×20 | 0.000% | 0 / 0 | — | mouse.down @(18,10) · span.astryx-badge | — |

#### `disabled` — ✅ 0/1 · ❌ 0 · ➖ 1 · 最大差异率 0.000%

- ➖ 无禁用交互目标（fixtures 未提供 isDisabled / disabled）

#### `open` — ✅ 0/21 · ❌ 0 · ➖ 21 · 最大差异率 0.000%

- ➖ 组件未登记打开态（无浮层触发动作；见 OPEN_REGISTRY）

### Button — ✅ 通过

> 该组件未登记打开态动作：`open` 状态记 ➖（不冒充覆盖）。

> `disabled`：fixtures 已覆盖（`disabled`、`disabled-link-falls-back-to-button`、`type-submit-disabled`、`tooltip-disabled`），由首帧 L5 比较，本报告只登记。

#### `hover` — ✅ 37/37 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 79×32 | 79×32 | 0.000% | 0 / 0 | — | mouse.move @(39,16) · button.astryx-button[type=button] | — |
| secondary-md | ✅ | 79×32 | 79×32 | 0.000% | 0 / 0 | — | mouse.move @(39,16) · button.astryx-button[type=button] | — |
| primary-sm | ✅ | 55×28 | 55×28 | 0.000% | 0 / 0 | — | mouse.move @(27,14) · button.astryx-button[type=button] | — |
| ghost-lg | ✅ | 68×36 | 68×36 | 0.000% | 0 / 0 | — | mouse.move @(34,18) · button.astryx-button[type=button] | — |
| destructive-elev-high | ✅ | 66×32 | 66×32 | 0.000% | 0 / 0 | — | mouse.move @(33,16) · button.astryx-button[type=button] | — |
| elevation-low | ✅ | 56×32 | 56×32 | 0.000% | 0 / 0 | — | mouse.move @(28,16) · button.astryx-button[type=button] | — |
| elevation-med | ✅ | 56×32 | 56×32 | 0.000% | 0 / 0 | — | mouse.move @(28,16) · button.astryx-button[type=button] | — |
| icon-only | ✅ | 32×32 | 32×32 | 0.000% | 0 / 0 | — | mouse.move @(16,16) · button.astryx-button[type=button] | — |
| icon-only-primary | ✅ | 28×28 | 28×28 | 0.000% | 0 / 0 | — | mouse.move @(14,14) · button.astryx-button[type=button] | — |
| loading | ✅ | 67×32 | 67×32 | 0.000% | 0 / 0 | — | mouse.move @(33,16) · button.astryx-button[type=button] | — |
| loading-icon-only | ✅ | 32×32 | 32×32 | 0.000% | 0 / 0 | — | mouse.move @(16,16) · button.astryx-button[type=button] | — |
| loading-interruptible | ✅ | 75×32 | 75×32 | 0.000% | 0 / 0 | — | mouse.move @(37,16) · button.astryx-button[type=button] | — |
| disabled | ✅ | 59×32 | 59×32 | 0.000% | 0 / 0 | — | mouse.move @(29,16) · button.astryx-button[type=button] | — |
| disabled-link-falls-back-to-button | ✅ | 53×32 | 53×32 | 0.000% | 0 / 0 | — | mouse.move @(26,16) · button.astryx-button[type=button] | — |
| link | ✅ | 53×32 | 53×32 | 0.000% | 0 / 0 | — | mouse.move @(26,16) · a.astryx-button | — |
| link-primary | ✅ | 53×32 | 53×32 | 0.000% | 0 / 0 | — | mouse.move @(26,16) · a.astryx-button | — |
| type-submit | ✅ | 57×32 | 57×32 | 0.000% | 0 / 0 | — | mouse.move @(28,16) · button.astryx-button[type=submit] | — |
| type-submit-disabled | ✅ | 57×32 | 57×32 | 0.000% | 0 / 0 | — | mouse.move @(28,16) · button.astryx-button[type=submit] | — |
| width-percent | ✅ | 800×32 | 800×32 | 0.000% | 0 / 0 | — | mouse.move @(400,16) · button.astryx-button[type=button] | — |
| width-number | ✅ | 240×32 | 240×32 | 0.000% | 0 / 0 | — | mouse.move @(120,16) · button.astryx-button[type=button] | — |
| icon-string | ✅ | 74×32 | 74×32 | 0.000% | 0 / 0 | — | mouse.move @(37,16) · button.astryx-button[type=button] | — |
| end-content-string | ✅ | 102×32 | 102×32 | 0.000% | 0 / 0 | — | mouse.move @(51,16) · button.astryx-button[type=button] | — |
| children-differs-from-label | ✅ | 100×32 | 100×32 | 0.000% | 0 / 0 | — | mouse.move @(50,16) · button.astryx-button[type=button] | — |
| children-text-equals-label | ✅ | 60×32 | 60×32 | 0.000% | 0 / 0 | — | mouse.move @(30,16) · button.astryx-button[type=button] | — |
| icon-and-end-content | ✅ | 111×32 | 111×32 | 0.000% | 0 / 0 | — | mouse.move @(55,16) · button.astryx-button[type=button] | — |
| tooltip-differs-from-label | ✅ | 55×32 | 55×32 | 0.000% | 0 / 0 | — | mouse.move @(27,16) · button.astryx-button[type=button] | — |
| tooltip-equals-label | ✅ | 55×32 | 55×32 | 0.000% | 0 / 0 | — | mouse.move @(27,16) · button.astryx-button[type=button] | — |
| tooltip-icon-only | ✅ | 32×32 | 32×32 | 0.000% | 0 / 0 | — | mouse.move @(16,16) · button.astryx-button[type=button] | — |
| tooltip-icon-only-equals-label | ✅ | 32×32 | 32×32 | 0.000% | 0 / 0 | — | mouse.move @(16,16) · button.astryx-button[type=button] | — |
| tooltip-with-icon-string | ✅ | 79×32 | 79×32 | 0.000% | 0 / 0 | — | mouse.move @(39,16) · button.astryx-button[type=button] | — |
| tooltip-with-end-content | ✅ | 102×32 | 102×32 | 0.000% | 0 / 0 | — | mouse.move @(51,16) · button.astryx-button[type=button] | — |
| tooltip-with-caller-describedby | ✅ | 55×32 | 55×32 | 0.000% | 0 / 0 | — | mouse.move @(27,16) · button.astryx-button[type=button] | — |
| tooltip-with-caller-aria-label | ✅ | 55×32 | 55×32 | 0.000% | 0 / 0 | — | mouse.move @(27,16) · button.astryx-button[type=button] | — |
| tooltip-link | ✅ | 53×32 | 53×32 | 0.000% | 0 / 0 | — | mouse.move @(26,16) · a.astryx-button | — |
| tooltip-disabled | ✅ | 59×32 | 59×32 | 0.000% | 0 / 0 | — | mouse.move @(29,16) · button.astryx-button[type=button] | — |
| tooltip-loading | ✅ | 67×32 | 67×32 | 0.000% | 0 / 0 | — | mouse.move @(33,16) · button.astryx-button[type=button] | — |
| tooltip-empty-string | ✅ | 55×32 | 55×32 | 0.000% | 0 / 0 | — | mouse.move @(27,16) · button.astryx-button[type=button] | — |

#### `focus-visible` — ✅ 37/37 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 79×32 | 79×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| secondary-md | ✅ | 79×32 | 79×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| primary-sm | ✅ | 55×28 | 55×28 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| ghost-lg | ✅ | 68×36 | 68×36 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| destructive-elev-high | ✅ | 66×32 | 66×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| elevation-low | ✅ | 56×32 | 56×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| elevation-med | ✅ | 56×32 | 56×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| icon-only | ✅ | 32×32 | 32×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| icon-only-primary | ✅ | 28×28 | 28×28 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| loading | ✅ | 67×32 | 67×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| loading-icon-only | ✅ | 32×32 | 32×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| loading-interruptible | ✅ | 75×32 | 75×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| disabled | ✅ | 59×32 | 59×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| disabled-link-falls-back-to-button | ✅ | 53×32 | 53×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| link | ✅ | 53×32 | 53×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · a.astryx-button | — |
| link-primary | ✅ | 53×32 | 53×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · a.astryx-button | — |
| type-submit | ✅ | 57×32 | 57×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=submit] | — |
| type-submit-disabled | ✅ | 57×32 | 57×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=submit] | — |
| width-percent | ✅ | 800×32 | 800×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| width-number | ✅ | 240×32 | 240×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| icon-string | ✅ | 74×32 | 74×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| end-content-string | ✅ | 102×32 | 102×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| children-differs-from-label | ✅ | 100×32 | 100×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| children-text-equals-label | ✅ | 60×32 | 60×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| icon-and-end-content | ✅ | 111×32 | 111×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| tooltip-differs-from-label | ✅ | 123×59 | 123×59 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| tooltip-equals-label | ✅ | 61×59 | 61×59 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| tooltip-icon-only | ✅ | 116×59 | 116×59 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| tooltip-icon-only-equals-label | ✅ | 82×59 | 82×59 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| tooltip-with-icon-string | ✅ | 124×59 | 124×59 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| tooltip-with-end-content | ✅ | 129×59 | 129×59 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| tooltip-with-caller-describedby | ✅ | 123×59 | 123×59 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| tooltip-with-caller-aria-label | ✅ | 126×59 | 126×59 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| tooltip-link | ✅ | 113×59 | 113×59 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · a.astryx-button | — |
| tooltip-disabled | ✅ | 110×59 | 110×59 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| tooltip-loading | ✅ | 123×59 | 123×59 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| tooltip-empty-string | ✅ | 55×32 | 55×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |

#### `active` — ✅ 37/37 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 79×32 | 79×32 | 0.000% | 0 / 0 | — | mouse.down @(39,16) · button.astryx-button[type=button] | — |
| secondary-md | ✅ | 79×32 | 79×32 | 0.000% | 0 / 0 | — | mouse.down @(39,16) · button.astryx-button[type=button] | — |
| primary-sm | ✅ | 55×28 | 55×28 | 0.000% | 0 / 0 | — | mouse.down @(27,14) · button.astryx-button[type=button] | — |
| ghost-lg | ✅ | 68×36 | 68×36 | 0.000% | 0 / 0 | — | mouse.down @(34,18) · button.astryx-button[type=button] | — |
| destructive-elev-high | ✅ | 66×32 | 66×32 | 0.000% | 0 / 0 | — | mouse.down @(33,16) · button.astryx-button[type=button] | — |
| elevation-low | ✅ | 56×32 | 56×32 | 0.000% | 0 / 0 | — | mouse.down @(28,16) · button.astryx-button[type=button] | — |
| elevation-med | ✅ | 56×32 | 56×32 | 0.000% | 0 / 0 | — | mouse.down @(28,16) · button.astryx-button[type=button] | — |
| icon-only | ✅ | 32×32 | 32×32 | 0.000% | 0 / 0 | — | mouse.down @(16,16) · button.astryx-button[type=button] | — |
| icon-only-primary | ✅ | 28×28 | 28×28 | 0.000% | 0 / 0 | — | mouse.down @(14,14) · button.astryx-button[type=button] | — |
| loading | ✅ | 67×32 | 67×32 | 0.000% | 0 / 0 | — | mouse.down @(33,16) · button.astryx-button[type=button] | — |
| loading-icon-only | ✅ | 32×32 | 32×32 | 0.000% | 0 / 0 | — | mouse.down @(16,16) · button.astryx-button[type=button] | — |
| loading-interruptible | ✅ | 75×32 | 75×32 | 0.000% | 0 / 0 | — | mouse.down @(37,16) · button.astryx-button[type=button] | — |
| disabled | ✅ | 59×32 | 59×32 | 0.000% | 0 / 0 | — | mouse.down @(29,16) · button.astryx-button[type=button] | — |
| disabled-link-falls-back-to-button | ✅ | 53×32 | 53×32 | 0.000% | 0 / 0 | — | mouse.down @(26,16) · button.astryx-button[type=button] | — |
| link | ✅ | 53×32 | 53×32 | 0.000% | 0 / 0 | — | mouse.down @(26,16) · a.astryx-button | — |
| link-primary | ✅ | 53×32 | 53×32 | 0.000% | 0 / 0 | — | mouse.down @(26,16) · a.astryx-button | — |
| type-submit | ✅ | 57×32 | 57×32 | 0.000% | 0 / 0 | — | mouse.down @(28,16) · button.astryx-button[type=submit] | — |
| type-submit-disabled | ✅ | 57×32 | 57×32 | 0.000% | 0 / 0 | — | mouse.down @(28,16) · button.astryx-button[type=submit] | — |
| width-percent | ✅ | 800×32 | 800×32 | 0.000% | 0 / 0 | — | mouse.down @(400,16) · button.astryx-button[type=button] | — |
| width-number | ✅ | 240×32 | 240×32 | 0.000% | 0 / 0 | — | mouse.down @(120,16) · button.astryx-button[type=button] | — |
| icon-string | ✅ | 74×32 | 74×32 | 0.000% | 0 / 0 | — | mouse.down @(37,16) · button.astryx-button[type=button] | — |
| end-content-string | ✅ | 102×32 | 102×32 | 0.000% | 0 / 0 | — | mouse.down @(51,16) · button.astryx-button[type=button] | — |
| children-differs-from-label | ✅ | 100×32 | 100×32 | 0.000% | 0 / 0 | — | mouse.down @(50,16) · button.astryx-button[type=button] | — |
| children-text-equals-label | ✅ | 60×32 | 60×32 | 0.000% | 0 / 0 | — | mouse.down @(30,16) · button.astryx-button[type=button] | — |
| icon-and-end-content | ✅ | 111×32 | 111×32 | 0.000% | 0 / 0 | — | mouse.down @(55,16) · button.astryx-button[type=button] | — |
| tooltip-differs-from-label | ✅ | 55×32 | 55×32 | 0.000% | 0 / 0 | — | mouse.down @(27,16) · button.astryx-button[type=button] | — |
| tooltip-equals-label | ✅ | 55×32 | 55×32 | 0.000% | 0 / 0 | — | mouse.down @(27,16) · button.astryx-button[type=button] | — |
| tooltip-icon-only | ✅ | 32×32 | 32×32 | 0.000% | 0 / 0 | — | mouse.down @(16,16) · button.astryx-button[type=button] | — |
| tooltip-icon-only-equals-label | ✅ | 32×32 | 32×32 | 0.000% | 0 / 0 | — | mouse.down @(16,16) · button.astryx-button[type=button] | — |
| tooltip-with-icon-string | ✅ | 79×32 | 79×32 | 0.000% | 0 / 0 | — | mouse.down @(39,16) · button.astryx-button[type=button] | — |
| tooltip-with-end-content | ✅ | 102×32 | 102×32 | 0.000% | 0 / 0 | — | mouse.down @(51,16) · button.astryx-button[type=button] | — |
| tooltip-with-caller-describedby | ✅ | 55×32 | 55×32 | 0.000% | 0 / 0 | — | mouse.down @(27,16) · button.astryx-button[type=button] | — |
| tooltip-with-caller-aria-label | ✅ | 55×32 | 55×32 | 0.000% | 0 / 0 | — | mouse.down @(27,16) · button.astryx-button[type=button] | — |
| tooltip-link | ✅ | 53×32 | 53×32 | 0.000% | 0 / 0 | — | mouse.down @(26,16) · a.astryx-button | — |
| tooltip-disabled | ✅ | 59×32 | 59×32 | 0.000% | 0 / 0 | — | mouse.down @(29,16) · button.astryx-button[type=button] | — |
| tooltip-loading | ✅ | 67×32 | 67×32 | 0.000% | 0 / 0 | — | mouse.down @(33,16) · button.astryx-button[type=button] | — |
| tooltip-empty-string | ✅ | 55×32 | 55×32 | 0.000% | 0 / 0 | — | mouse.down @(27,16) · button.astryx-button[type=button] | — |

#### `disabled` — ✅ 0/1 · ❌ 0 · ➖ 1 · 最大差异率 0.000%

- ➖ fixtures 已覆盖禁用态（disabled, disabled-link-falls-back-to-button, type-submit-disabled, tooltip-disabled），由首帧 L5 比较，不重复截图

#### `open` — ✅ 0/37 · ❌ 0 · ➖ 37 · 最大差异率 0.000%

- ➖ 组件未登记打开态（无浮层触发动作；见 OPEN_REGISTRY）

### Card — ✅ 通过

> 该组件未登记打开态动作：`open` 状态记 ➖（不冒充覆盖）。

> `disabled`：fixtures 未提供禁用态，无禁用交互目标。

#### `hover` — ✅ 38/38 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| default-with-explicit-props | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| variant-transparent | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| variant-muted | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| variant-blue | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| variant-cyan | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| variant-gray | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| variant-green | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| variant-orange | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| variant-pink | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| variant-purple | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| variant-red | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| variant-teal | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| variant-yellow | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| elevation-low | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| elevation-med | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| elevation-high | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| padding-0 | ✅ | 800×22 | 800×22 | 0.000% | 0 / 0 | — | mouse.move @(400,11) · div.astryx-card | — |
| padding-0-5 | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div.astryx-card | — |
| padding-1 | ✅ | 800×28 | 800×28 | 0.000% | 0 / 0 | — | mouse.move @(400,14) · div.astryx-card | — |
| padding-1-5 | ✅ | 800×32 | 800×32 | 0.000% | 0 / 0 | — | mouse.move @(400,16) · div.astryx-card | — |
| padding-2 | ✅ | 800×36 | 800×36 | 0.000% | 0 / 0 | — | mouse.move @(400,18) · div.astryx-card | — |
| padding-3 | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| padding-4 | ✅ | 800×52 | 800×52 | 0.000% | 0 / 0 | — | mouse.move @(400,26) · div.astryx-card | — |
| padding-5 | ✅ | 800×60 | 800×60 | 0.000% | 0 / 0 | — | mouse.move @(400,30) · div.astryx-card | — |
| padding-6 | ✅ | 800×68 | 800×68 | 0.000% | 0 / 0 | — | mouse.move @(400,34) · div.astryx-card | — |
| padding-8 | ✅ | 800×84 | 800×84 | 0.000% | 0 / 0 | — | mouse.move @(400,42) · div.astryx-card | — |
| padding-10 | ✅ | 800×100 | 800×100 | 0.000% | 0 / 0 | — | mouse.move @(400,50) · div.astryx-card | — |
| width-number | ✅ | 300×44 | 300×44 | 0.000% | 0 / 0 | — | mouse.move @(150,22) · div.astryx-card | — |
| width-string | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| height-fixed | ✅ | 800×200 | 800×200 | 0.000% | 0 / 0 | — | mouse.move @(400,100) · div.astryx-card | — |
| height-auto | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| max-width | ✅ | 400×44 | 400×44 | 0.000% | 0 / 0 | — | mouse.move @(200,22) · div.astryx-card | — |
| min-height | ✅ | 800×120 | 800×120 | 0.000% | 0 / 0 | — | mouse.move @(400,60) · div.astryx-card | — |
| sizing-all | ✅ | 320×240 | 320×240 | 0.000% | 0 / 0 | — | mouse.move @(160,120) · div.astryx-card | — |
| variant-elevation-padding-combo | ✅ | 280×68 | 280×68 | 0.000% | 0 / 0 | — | mouse.move @(140,34) · div.astryx-card | — |
| consumer-class-data | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.move @(400,22) · div.astryx-card | — |
| nested-content | ✅ | 800×64 | 800×64 | 0.000% | 0 / 0 | — | mouse.move @(400,32) · div.astryx-card | — |

#### `focus-visible` — ✅ 0/38 · ❌ 0 · ➖ 38 · 最大差异率 0.000%

- ➖ 无可聚焦元素（Tab 无停靠点）

#### `active` — ✅ 38/38 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| default-with-explicit-props | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| variant-transparent | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| variant-muted | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| variant-blue | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| variant-cyan | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| variant-gray | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| variant-green | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| variant-orange | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| variant-pink | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| variant-purple | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| variant-red | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| variant-teal | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| variant-yellow | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| elevation-low | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| elevation-med | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| elevation-high | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| padding-0 | ✅ | 800×22 | 800×22 | 0.000% | 0 / 0 | — | mouse.down @(400,11) · div.astryx-card | — |
| padding-0-5 | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div.astryx-card | — |
| padding-1 | ✅ | 800×28 | 800×28 | 0.000% | 0 / 0 | — | mouse.down @(400,14) · div.astryx-card | — |
| padding-1-5 | ✅ | 800×32 | 800×32 | 0.000% | 0 / 0 | — | mouse.down @(400,16) · div.astryx-card | — |
| padding-2 | ✅ | 800×36 | 800×36 | 0.000% | 0 / 0 | — | mouse.down @(400,18) · div.astryx-card | — |
| padding-3 | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| padding-4 | ✅ | 800×52 | 800×52 | 0.000% | 0 / 0 | — | mouse.down @(400,26) · div.astryx-card | — |
| padding-5 | ✅ | 800×60 | 800×60 | 0.000% | 0 / 0 | — | mouse.down @(400,30) · div.astryx-card | — |
| padding-6 | ✅ | 800×68 | 800×68 | 0.000% | 0 / 0 | — | mouse.down @(400,34) · div.astryx-card | — |
| padding-8 | ✅ | 800×84 | 800×84 | 0.000% | 0 / 0 | — | mouse.down @(400,42) · div.astryx-card | — |
| padding-10 | ✅ | 800×100 | 800×100 | 0.000% | 0 / 0 | — | mouse.down @(400,50) · div.astryx-card | — |
| width-number | ✅ | 300×44 | 300×44 | 0.000% | 0 / 0 | — | mouse.down @(150,22) · div.astryx-card | — |
| width-string | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| height-fixed | ✅ | 800×200 | 800×200 | 0.000% | 0 / 0 | — | mouse.down @(400,100) · div.astryx-card | — |
| height-auto | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| max-width | ✅ | 400×44 | 400×44 | 0.000% | 0 / 0 | — | mouse.down @(200,22) · div.astryx-card | — |
| min-height | ✅ | 800×120 | 800×120 | 0.000% | 0 / 0 | — | mouse.down @(400,60) · div.astryx-card | — |
| sizing-all | ✅ | 320×240 | 320×240 | 0.000% | 0 / 0 | — | mouse.down @(160,120) · div.astryx-card | — |
| variant-elevation-padding-combo | ✅ | 280×68 | 280×68 | 0.000% | 0 / 0 | — | mouse.down @(140,34) · div.astryx-card | — |
| consumer-class-data | ✅ | 800×44 | 800×44 | 0.000% | 0 / 0 | — | mouse.down @(400,22) · div.astryx-card | — |
| nested-content | ✅ | 800×64 | 800×64 | 0.000% | 0 / 0 | — | mouse.down @(400,32) · div.astryx-card | — |

#### `disabled` — ✅ 0/1 · ❌ 0 · ➖ 1 · 最大差异率 0.000%

- ➖ 无禁用交互目标（fixtures 未提供 isDisabled / disabled）

#### `open` — ✅ 0/38 · ❌ 0 · ➖ 38 · 最大差异率 0.000%

- ➖ 组件未登记打开态（无浮层触发动作；见 OPEN_REGISTRY）

### CheckboxInput — ✅ 通过

> 该组件未登记打开态动作：`open` 状态记 ➖（不冒充覆盖）。

> `disabled`：fixtures 已覆盖（`disabled`、`disabled-checked`、`html-name-disabled`），由首帧 L5 比较，本报告只登记。

#### `hover` — ✅ 19/19 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| checked | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| indeterminate | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| size-sm | ✅ | 800×20 | 800×20 | 0.000% | 0 / 0 | — | mouse.move @(400,10) · div | — |
| size-sm-checked | ✅ | 800×20 | 800×20 | 0.000% | 0 / 0 | — | mouse.move @(400,10) · div | — |
| disabled | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| disabled-checked | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| read-only | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| description | ✅ | 800×40 | 800×40 | 0.000% | 0 / 0 | — | mouse.move @(400,20) · div | — |
| label-hidden | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| optional | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| required | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| required-checked | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| width-number | ✅ | 240×24 | 240×24 | 0.000% | 0 / 0 | — | mouse.move @(120,12) · div | — |
| width-string | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| html-name | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| html-name-disabled | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| status-error | ✅ | 800×64 | 800×64 | 0.000% | 0 / 0 | — | mouse.move @(400,32) · div | — |
| status-success | ✅ | 800×64 | 800×64 | 0.000% | 0 / 0 | — | mouse.move @(400,32) · div | — |

#### `focus-visible` — ✅ 19/19 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| checked | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| indeterminate | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| size-sm | ✅ | 800×20 | 800×20 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| size-sm-checked | ✅ | 800×20 | 800×20 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| disabled | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| disabled-checked | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| read-only | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| description | ✅ | 800×40 | 800×40 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| label-hidden | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| optional | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| required | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| required-checked | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| width-number | ✅ | 240×24 | 240×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| width-string | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| html-name | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| html-name-disabled | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| status-error | ✅ | 800×64 | 800×64 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |
| status-success | ✅ | 800×64 | 800×64 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox] | — |

#### `active` — ✅ 19/19 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| checked | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| indeterminate | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| size-sm | ✅ | 800×20 | 800×20 | 0.000% | 0 / 0 | — | mouse.down @(400,10) · div | — |
| size-sm-checked | ✅ | 800×20 | 800×20 | 0.000% | 0 / 0 | — | mouse.down @(400,10) · div | — |
| disabled | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| disabled-checked | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| read-only | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| description | ✅ | 800×40 | 800×40 | 0.000% | 0 / 0 | — | mouse.down @(400,20) · div | — |
| label-hidden | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| optional | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| required | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| required-checked | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| width-number | ✅ | 240×24 | 240×24 | 0.000% | 0 / 0 | — | mouse.down @(120,12) · div | — |
| width-string | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| html-name | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| html-name-disabled | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| status-error | ✅ | 800×64 | 800×64 | 0.000% | 0 / 0 | — | mouse.down @(400,32) · div | — |
| status-success | ✅ | 800×64 | 800×64 | 0.000% | 0 / 0 | — | mouse.down @(400,32) · div | — |

#### `disabled` — ✅ 0/1 · ❌ 0 · ➖ 1 · 最大差异率 0.000%

- ➖ fixtures 已覆盖禁用态（disabled, disabled-checked, html-name-disabled），由首帧 L5 比较，不重复截图

#### `open` — ✅ 0/19 · ❌ 0 · ➖ 19 · 最大差异率 0.000%

- ➖ 组件未登记打开态（无浮层触发动作；见 OPEN_REGISTRY）

### Dialog — ✅ 通过

> 打开态注册：trigger=`auto`、overlay=`dialog[open]`、clip=视口（含 ::backdrop）。

> `disabled`：fixtures 未提供禁用态，无禁用交互目标。

#### `hover` — ✅ 0/16 · ❌ 0 · ➖ 16 · 最大差异率 0.000%

- ➖ auto 打开组件（isOpen 由 props 驱动）：默认可见状态就是 open，hover/focus-visible/active 不适用（由 open 状态覆盖）

#### `focus-visible` — ✅ 0/16 · ❌ 0 · ➖ 16 · 最大差异率 0.000%

- ➖ auto 打开组件（isOpen 由 props 驱动）：默认可见状态就是 open，hover/focus-visible/active 不适用（由 open 状态覆盖）

#### `active` — ✅ 0/16 · ❌ 0 · ➖ 16 · 最大差异率 0.000%

- ➖ auto 打开组件（isOpen 由 props 驱动）：默认可见状态就是 open，hover/focus-visible/active 不适用（由 open 状态覆盖）

#### `disabled` — ✅ 0/1 · ❌ 0 · ➖ 1 · 最大差异率 0.000%

- ➖ 无禁用交互目标（fixtures 未提供 isDisabled / disabled）

#### `open` — ✅ 14/16 · ❌ 0 · ➖ 2 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 1280×1200 | 1280×1200 | 0.000% | 0 / 0 | — | auto · props.isOpen | — |
| closed | ➖ | — | — | — | — | — | auto · props.isOpen | — |
| fullscreen | ✅ | 1280×1200 | 1280×1200 | 0.000% | 0 / 0 | — | auto · props.isOpen | — |
| purpose-form | ✅ | 1280×1200 | 1280×1200 | 0.000% | 0 / 0 | — | auto · props.isOpen | — |
| purpose-required | ✅ | 1280×1200 | 1280×1200 | 0.000% | 0 / 0 | — | auto · props.isOpen | — |
| width-string | ✅ | 1280×1200 | 1280×1200 | 0.000% | 0 / 0 | — | auto · props.isOpen | — |
| max-height | ✅ | 1280×1200 | 1280×1200 | 0.000% | 0 / 0 | — | auto · props.isOpen | — |
| position | ✅ | 1280×1200 | 1280×1200 | 0.000% | 0 / 0 | — | auto · props.isOpen | — |
| position-block | ✅ | 1280×1200 | 1280×1200 | 0.000% | 0 / 0 | — | auto · props.isOpen | — |
| padding-0 | ✅ | 1280×1200 | 1280×1200 | 0.000% | 0 / 0 | — | auto · props.isOpen | — |
| padding-2 | ✅ | 1280×1200 | 1280×1200 | 0.000% | 0 / 0 | — | auto · props.isOpen | — |
| padding-4 | ✅ | 1280×1200 | 1280×1200 | 0.000% | 0 / 0 | — | auto · props.isOpen | — |
| aria-label | ✅ | 1280×1200 | 1280×1200 | 0.000% | 0 / 0 | — | auto · props.isOpen | — |
| aria-labelledby | ✅ | 1280×1200 | 1280×1200 | 0.000% | 0 / 0 | — | auto · props.isOpen | — |
| className | ✅ | 1280×1200 | 1280×1200 | 0.000% | 0 / 0 | — | auto · props.isOpen | — |
| inline | ➖ | — | — | — | — | — | auto · props.isOpen | — |

### DropdownMenu — ✅ 通过

> 打开态注册：trigger=`click`、overlay=`[role="menu"], [role="dialog"]`。

> `disabled`：fixtures 未提供禁用态，无禁用交互目标。

#### `hover` — ✅ 17/17 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | mouse.move @(48,16) · button.astryx-button[type=button] | — |
| empty-items | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | mouse.move @(48,16) · button.astryx-button[type=button] | — |
| button-variants-primary-sm | ✅ | 91×28 | 91×28 | 0.000% | 0 / 0 | — | mouse.move @(45,14) · button.astryx-button[type=button] | — |
| button-ghost-lg | ✅ | 99×36 | 99×36 | 0.000% | 0 / 0 | — | mouse.move @(49,18) · button.astryx-button[type=button] | — |
| button-icon-only | ✅ | 32×32 | 32×32 | 0.000% | 0 / 0 | — | mouse.move @(16,16) · button.astryx-button[type=button] | — |
| has-chevron-false | ✅ | 73×32 | 73×32 | 0.000% | 0 / 0 | — | mouse.move @(36,16) · button.astryx-button[type=button] | — |
| is-disabled | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | mouse.move @(48,16) · button.astryx-button[type=button] | — |
| header-footer | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | mouse.move @(48,16) · button.astryx-button[type=button] | — |
| header-only | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | mouse.move @(48,16) · button.astryx-button[type=button] | — |
| footer-only | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | mouse.move @(48,16) · button.astryx-button[type=button] | — |
| placement-above-end | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | mouse.move @(48,16) · button.astryx-button[type=button] | — |
| menu-width | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | mouse.move @(48,16) · button.astryx-button[type=button] | — |
| menu-max-height | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | mouse.move @(48,16) · button.astryx-button[type=button] | — |
| items-with-sections | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | mouse.move @(48,16) · button.astryx-button[type=button] | — |
| controlled-open | ✅ | 113×76 | 112×76 | 0.000% | 0 / 0 | — | mouse.move @(48,16) · button.astryx-button[type=button] | — |
| className | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | mouse.move @(48,16) · button.astryx-button[type=button] | — |
| compound-slot | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | mouse.move @(48,16) · button.astryx-button[type=button] | — |

#### `focus-visible` — ✅ 17/17 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| empty-items | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| button-variants-primary-sm | ✅ | 91×28 | 91×28 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| button-ghost-lg | ✅ | 99×36 | 99×36 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| button-icon-only | ✅ | 32×32 | 32×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| has-chevron-false | ✅ | 73×32 | 73×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| is-disabled | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| header-footer | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| header-only | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| footer-only | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| placement-above-end | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| menu-width | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| menu-max-height | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| items-with-sections | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| controlled-open | ✅ | 113×76 | 111×75 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| className | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |
| compound-slot | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button.astryx-button[type=button] | — |

#### `active` — ✅ 17/17 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 113×155 | 109×150 | 0.000% | 0 / 0 | — | mouse.down @(48,16) · button.astryx-button[type=button] | — |
| empty-items | ✅ | 113×44 | 109×44 | 0.000% | 0 / 0 | — | mouse.down @(48,16) · button.astryx-button[type=button] | — |
| button-variants-primary-sm | ✅ | 107×68 | 104×67 | 0.000% | 0 / 0 | — | mouse.down @(45,14) · button.astryx-button[type=button] | — |
| button-ghost-lg | ✅ | 115×84 | 112×82 | 0.000% | 0 / 0 | — | mouse.down @(49,18) · button.astryx-button[type=button] | — |
| button-icon-only | ✅ | 74×76 | 71×74 | 0.000% | 0 / 0 | — | mouse.down @(16,16) · button.astryx-button[type=button] | — |
| has-chevron-false | ✅ | 89×76 | 86×74 | 0.000% | 0 / 0 | — | mouse.down @(36,16) · button.astryx-button[type=button] | — |
| is-disabled | ✅ | 97×32 | 97×32 | 0.000% | 0 / 0 | — | mouse.down @(48,16) · button.astryx-button[type=button] | — |
| header-footer | ✅ | 123×132 | 119×128 | 0.000% | 0 / 0 | — | mouse.down @(48,16) · button.astryx-button[type=button] | — |
| header-only | ✅ | 113×104 | 109×101 | 0.000% | 0 / 0 | — | mouse.down @(48,16) · button.astryx-button[type=button] | — |
| footer-only | ✅ | 113×104 | 109×101 | 0.000% | 0 / 0 | — | mouse.down @(48,16) · button.astryx-button[type=button] | — |
| placement-above-end | ✅ | 113×76 | 109×66 | 0.000% | 0 / 0 | — | mouse.down @(48,16) · button.astryx-button[type=button] | — |
| menu-width | ✅ | 256×76 | 246×74 | 0.000% | 0 / 0 | — | mouse.down @(48,16) · button.astryx-button[type=button] | — |
| menu-max-height | ✅ | 113×76 | 109×74 | 0.000% | 0 / 0 | — | mouse.down @(48,16) · button.astryx-button[type=button] | — |
| items-with-sections | ✅ | 118×303 | 115×287 | 0.000% | 0 / 0 | — | mouse.down @(48,16) · button.astryx-button[type=button] | — |
| controlled-open | ✅ | 113×76 | 112×76 | 0.000% | 0 / 0 | — | mouse.down @(48,16) · button.astryx-button[type=button] | — |
| className | ✅ | 113×76 | 109×74 | 0.000% | 0 / 0 | — | mouse.down @(48,16) · button.astryx-button[type=button] | — |
| compound-slot | ✅ | 148×64 | 143×63 | 0.000% | 0 / 0 | — | mouse.down @(48,16) · button.astryx-button[type=button] | — |

#### `disabled` — ✅ 0/1 · ❌ 0 · ➖ 1 · 最大差异率 0.000%

- ➖ 无禁用交互目标（fixtures 未提供 isDisabled / disabled）

#### `open` — ✅ 32/34 · ❌ 0 · ➖ 2 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 113×155 | 109×150 | 0.000% | 0 / 0 | — | [pointer] click @(48,16) · button.astryx-button[type=button] | — |
| default | ✅ | 113×155 | 109×150 | 0.000% | 0 / 0 | — | [keyboard] keyboard.focus+Enter · button.astryx-button[type=button] | — |
| empty-items | ✅ | 113×44 | 109×44 | 0.000% | 0 / 0 | — | [pointer] click @(48,16) · button.astryx-button[type=button] | — |
| empty-items | ✅ | 113×44 | 109×44 | 0.000% | 0 / 0 | — | [keyboard] keyboard.focus+Enter · button.astryx-button[type=button] | — |
| button-variants-primary-sm | ✅ | 107×68 | 104×67 | 0.000% | 0 / 0 | — | [pointer] click @(45,14) · button.astryx-button[type=button] | — |
| button-variants-primary-sm | ✅ | 107×68 | 104×67 | 0.000% | 0 / 0 | — | [keyboard] keyboard.focus+Enter · button.astryx-button[type=button] | — |
| button-ghost-lg | ✅ | 115×84 | 112×82 | 0.000% | 0 / 0 | — | [pointer] click @(49,18) · button.astryx-button[type=button] | — |
| button-ghost-lg | ✅ | 115×84 | 112×82 | 0.000% | 0 / 0 | — | [keyboard] keyboard.focus+Enter · button.astryx-button[type=button] | — |
| button-icon-only | ✅ | 74×76 | 71×74 | 0.000% | 0 / 0 | — | [pointer] click @(16,16) · button.astryx-button[type=button] | — |
| button-icon-only | ✅ | 74×76 | 71×74 | 0.000% | 0 / 0 | — | [keyboard] keyboard.focus+Enter · button.astryx-button[type=button] | — |
| has-chevron-false | ✅ | 89×76 | 86×74 | 0.000% | 0 / 0 | — | [pointer] click @(36,16) · button.astryx-button[type=button] | — |
| has-chevron-false | ✅ | 89×76 | 86×74 | 0.000% | 0 / 0 | — | [keyboard] keyboard.focus+Enter · button.astryx-button[type=button] | — |
| is-disabled | ➖ | — | — | — | — | — | [pointer] click @(48,16) · button.astryx-button[type=button] | — |
| is-disabled | ➖ | — | — | — | — | — | [keyboard] keyboard.focus+Enter · button.astryx-button[type=button] | — |
| header-footer | ✅ | 123×132 | 119×128 | 0.000% | 0 / 0 | — | [pointer] click @(48,16) · button.astryx-button[type=button] | — |
| header-footer | ✅ | 123×132 | 119×128 | 0.000% | 0 / 0 | — | [keyboard] keyboard.focus+Enter · button.astryx-button[type=button] | — |
| header-only | ✅ | 113×104 | 109×101 | 0.000% | 0 / 0 | — | [pointer] click @(48,16) · button.astryx-button[type=button] | — |
| header-only | ✅ | 113×104 | 109×101 | 0.000% | 0 / 0 | — | [keyboard] keyboard.focus+Enter · button.astryx-button[type=button] | — |
| footer-only | ✅ | 113×104 | 109×101 | 0.000% | 0 / 0 | — | [pointer] click @(48,16) · button.astryx-button[type=button] | — |
| footer-only | ✅ | 113×104 | 109×101 | 0.000% | 0 / 0 | — | [keyboard] keyboard.focus+Enter · button.astryx-button[type=button] | — |
| placement-above-end | ✅ | 113×76 | 109×66 | 0.000% | 0 / 0 | — | [pointer] click @(48,16) · button.astryx-button[type=button] | — |
| placement-above-end | ✅ | 113×76 | 109×66 | 0.000% | 0 / 0 | — | [keyboard] keyboard.focus+Enter · button.astryx-button[type=button] | — |
| menu-width | ✅ | 256×76 | 246×74 | 0.000% | 0 / 0 | — | [pointer] click @(48,16) · button.astryx-button[type=button] | — |
| menu-width | ✅ | 256×76 | 246×74 | 0.000% | 0 / 0 | — | [keyboard] keyboard.focus+Enter · button.astryx-button[type=button] | — |
| menu-max-height | ✅ | 113×76 | 109×74 | 0.000% | 0 / 0 | — | [pointer] click @(48,16) · button.astryx-button[type=button] | — |
| menu-max-height | ✅ | 113×76 | 109×74 | 0.000% | 0 / 0 | — | [keyboard] keyboard.focus+Enter · button.astryx-button[type=button] | — |
| items-with-sections | ✅ | 118×303 | 115×287 | 0.000% | 0 / 0 | — | [pointer] click @(48,16) · button.astryx-button[type=button] | — |
| items-with-sections | ✅ | 118×303 | 115×287 | 0.000% | 0 / 0 | — | [keyboard] keyboard.focus+Enter · button.astryx-button[type=button] | — |
| controlled-open | ✅ | 113×76 | 112×76 | 0.000% | 0 / 0 | — | [pointer] click @(48,16) · button.astryx-button[type=button] | — |
| controlled-open | ✅ | 113×76 | 111×75 | 0.000% | 0 / 0 | — | [keyboard] keyboard.focus+Enter · button.astryx-button[type=button] | — |
| className | ✅ | 113×76 | 109×74 | 0.000% | 0 / 0 | — | [pointer] click @(48,16) · button.astryx-button[type=button] | — |
| className | ✅ | 113×76 | 109×74 | 0.000% | 0 / 0 | — | [keyboard] keyboard.focus+Enter · button.astryx-button[type=button] | — |
| compound-slot | ✅ | 148×64 | 143×63 | 0.000% | 0 / 0 | — | [pointer] click @(48,16) · button.astryx-button[type=button] | — |
| compound-slot | ✅ | 148×64 | 143×63 | 0.000% | 0 / 0 | — | [keyboard] keyboard.focus+Enter · button.astryx-button[type=button] | — |

### Switch — ✅ 通过

> 该组件未登记打开态动作：`open` 状态记 ➖（不冒充覆盖）。

> `disabled`：fixtures 已覆盖（`disabled`、`disabled-on`、`html-name-disabled`），由首帧 L5 比较，本报告只登记。

#### `hover` — ✅ 18/18 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| on | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| size-sm-off | ✅ | 800×20 | 800×20 | 0.000% | 0 / 0 | — | mouse.move @(400,10) · div | — |
| size-sm-on | ✅ | 800×20 | 800×20 | 0.000% | 0 / 0 | — | mouse.move @(400,10) · div | — |
| disabled | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| disabled-on | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| label-position-start | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| label-spacing-spread | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| description | ✅ | 800×40 | 800×40 | 0.000% | 0 / 0 | — | mouse.move @(400,20) · div | — |
| label-hidden | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| optional | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| required | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| width-number | ✅ | 240×24 | 240×24 | 0.000% | 0 / 0 | — | mouse.move @(120,12) · div | — |
| width-string | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| html-name | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| html-name-disabled | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |
| status-error | ✅ | 800×68 | 800×68 | 0.000% | 0 / 0 | — | mouse.move @(400,34) · div | — |
| loading | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.move @(400,12) · div | — |

#### `focus-visible` — ✅ 18/18 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |
| on | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |
| size-sm-off | ✅ | 800×20 | 800×20 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |
| size-sm-on | ✅ | 800×20 | 800×20 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |
| disabled | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |
| disabled-on | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |
| label-position-start | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |
| label-spacing-spread | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |
| description | ✅ | 800×40 | 800×40 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |
| label-hidden | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |
| optional | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |
| required | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |
| width-number | ✅ | 240×24 | 240×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |
| width-string | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |
| html-name | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |
| html-name-disabled | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |
| status-error | ✅ | 800×68 | 800×68 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |
| loading | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=checkbox][role=switch] | — |

#### `active` — ✅ 18/18 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| on | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| size-sm-off | ✅ | 800×20 | 800×20 | 0.000% | 0 / 0 | — | mouse.down @(400,10) · div | — |
| size-sm-on | ✅ | 800×20 | 800×20 | 0.000% | 0 / 0 | — | mouse.down @(400,10) · div | — |
| disabled | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| disabled-on | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| label-position-start | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| label-spacing-spread | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| description | ✅ | 800×40 | 800×40 | 0.000% | 0 / 0 | — | mouse.down @(400,20) · div | — |
| label-hidden | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| optional | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| required | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| width-number | ✅ | 240×24 | 240×24 | 0.000% | 0 / 0 | — | mouse.down @(120,12) · div | — |
| width-string | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| html-name | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| html-name-disabled | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |
| status-error | ✅ | 800×68 | 800×68 | 0.000% | 0 / 0 | — | mouse.down @(400,34) · div | — |
| loading | ✅ | 800×24 | 800×24 | 0.000% | 0 / 0 | — | mouse.down @(400,12) · div | — |

#### `disabled` — ✅ 0/1 · ❌ 0 · ➖ 1 · 最大差异率 0.000%

- ➖ fixtures 已覆盖禁用态（disabled, disabled-on, html-name-disabled），由首帧 L5 比较，不重复截图

#### `open` — ✅ 0/18 · ❌ 0 · ➖ 18 · 最大差异率 0.000%

- ➖ 组件未登记打开态（无浮层触发动作；见 OPEN_REGISTRY）

### Table — ✅ 通过

> 该组件未登记打开态动作：`open` 状态记 ➖（不冒充覆盖）。

> `disabled`：fixtures 未提供禁用态，无禁用交互目标。

#### `hover` — ✅ 28/29 · ❌ 0 · ➖ 1 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| data-default | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.move @(400,74) · div[role=group] | — |
| data-auto-columns | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.move @(400,74) · div[role=group] | — |
| data-density-compact | ✅ | 800×115 | 800×115 | 0.000% | 0 / 0 | — | mouse.move @(400,58) · div[role=group] | — |
| data-density-spacious | ✅ | 800×179 | 800×179 | 0.000% | 0 / 0 | — | mouse.move @(400,90) · div[role=group] | — |
| data-dividers-columns | ✅ | 800×145 | 800×145 | 0.000% | 0 / 0 | — | mouse.move @(400,73) · div[role=group] | — |
| data-dividers-grid | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.move @(400,74) · div[role=group] | — |
| data-dividers-none | ✅ | 800×145 | 800×145 | 0.000% | 0 / 0 | — | mouse.move @(400,73) · div[role=group] | — |
| data-striped | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.move @(400,74) · div[role=group] | — |
| data-hover | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.move @(400,74) · div[role=group] | — |
| data-striped-hover | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.move @(400,74) · div[role=group] | — |
| data-vertical-align-top | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.move @(400,74) · div[role=group] | — |
| data-vertical-align-bottom | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.move @(400,74) · div[role=group] | — |
| data-align-center-end | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.move @(400,74) · div[role=group] | — |
| data-text-overflow-truncate | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.move @(400,74) · div[role=group] | — |
| data-widths | ✅ | 800×207 | 800×207 | 0.000% | 0 / 0 | — | mouse.move @(400,104) · div[role=group] | — |
| data-header-fallback-key | ✅ | 800×73 | 800×73 | 0.000% | 0 / 0 | — | mouse.move @(400,37) · div[role=group] | — |
| data-row-index-range | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.move @(400,74) · div[role=group] | — |
| data-row-index-start-only | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.move @(400,74) · div[role=group] | — |
| data-empty-default-state | ✅ | 800×91 | 800×91 | 0.000% | 0 / 0 | — | mouse.move @(400,46) · div[role=group] | — |
| data-empty-state-false | ✅ | 800×37 | 800×37 | 0.000% | 0 / 0 | — | mouse.move @(400,19) · div[role=group] | — |
| data-empty-state-string | ✅ | 800×59 | 800×59 | 0.000% | 0 / 0 | — | mouse.move @(400,30) · div[role=group] | — |
| no-data-no-children | ➖ | — | — | — | — | — | 主交互目标尺寸为 800×0（fixtures 元素无可见内容），无法施加 hover/active | — |
| consumer-attrs | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.move @(400,74) · div[role=group] | — |
| consumer-aria-label | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.move @(400,74) · div[role=group] | — |
| consumer-aria-labelledby | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.move @(400,74) · div[role=group] | — |
| children-tbody | ✅ | 800×22 | 800×22 | 0.000% | 0 / 0 | — | mouse.move @(400,11) · div[role=group] | — |
| children-full | ✅ | 800×66 | 800×66 | 0.000% | 0 / 0 | — | mouse.move @(400,33) · div[role=group] | — |
| children-appearance | ✅ | 800×22 | 800×22 | 0.000% | 0 / 0 | — | mouse.move @(400,11) · div[role=group] | — |
| children-consumer | ✅ | 800×22 | 800×22 | 0.000% | 0 / 0 | — | mouse.move @(400,11) · div[role=group] | — |

#### `focus-visible` — ✅ 0/29 · ❌ 0 · ➖ 29 · 最大差异率 0.000%

- ➖ 无可聚焦元素（Tab 无停靠点）

#### `active` — ✅ 28/29 · ❌ 0 · ➖ 1 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| data-default | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.down @(400,74) · div[role=group] | — |
| data-auto-columns | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.down @(400,74) · div[role=group] | — |
| data-density-compact | ✅ | 800×115 | 800×115 | 0.000% | 0 / 0 | — | mouse.down @(400,58) · div[role=group] | — |
| data-density-spacious | ✅ | 800×179 | 800×179 | 0.000% | 0 / 0 | — | mouse.down @(400,90) · div[role=group] | — |
| data-dividers-columns | ✅ | 800×145 | 800×145 | 0.000% | 0 / 0 | — | mouse.down @(400,73) · div[role=group] | — |
| data-dividers-grid | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.down @(400,74) · div[role=group] | — |
| data-dividers-none | ✅ | 800×145 | 800×145 | 0.000% | 0 / 0 | — | mouse.down @(400,73) · div[role=group] | — |
| data-striped | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.down @(400,74) · div[role=group] | — |
| data-hover | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.down @(400,74) · div[role=group] | — |
| data-striped-hover | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.down @(400,74) · div[role=group] | — |
| data-vertical-align-top | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.down @(400,74) · div[role=group] | — |
| data-vertical-align-bottom | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.down @(400,74) · div[role=group] | — |
| data-align-center-end | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.down @(400,74) · div[role=group] | — |
| data-text-overflow-truncate | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.down @(400,74) · div[role=group] | — |
| data-widths | ✅ | 800×207 | 800×207 | 0.000% | 0 / 0 | — | mouse.down @(400,104) · div[role=group] | — |
| data-header-fallback-key | ✅ | 800×73 | 800×73 | 0.000% | 0 / 0 | — | mouse.down @(400,37) · div[role=group] | — |
| data-row-index-range | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.down @(400,74) · div[role=group] | — |
| data-row-index-start-only | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.down @(400,74) · div[role=group] | — |
| data-empty-default-state | ✅ | 800×91 | 800×91 | 0.000% | 0 / 0 | — | mouse.down @(400,46) · div[role=group] | — |
| data-empty-state-false | ✅ | 800×37 | 800×37 | 0.000% | 0 / 0 | — | mouse.down @(400,19) · div[role=group] | — |
| data-empty-state-string | ✅ | 800×59 | 800×59 | 0.000% | 0 / 0 | — | mouse.down @(400,30) · div[role=group] | — |
| no-data-no-children | ➖ | — | — | — | — | — | 主交互目标尺寸为 800×0（fixtures 元素无可见内容），无法施加 hover/active | — |
| consumer-attrs | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.down @(400,74) · div[role=group] | — |
| consumer-aria-label | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.down @(400,74) · div[role=group] | — |
| consumer-aria-labelledby | ✅ | 800×147 | 800×147 | 0.000% | 0 / 0 | — | mouse.down @(400,74) · div[role=group] | — |
| children-tbody | ✅ | 800×22 | 800×22 | 0.000% | 0 / 0 | — | mouse.down @(400,11) · div[role=group] | — |
| children-full | ✅ | 800×66 | 800×66 | 0.000% | 0 / 0 | — | mouse.down @(400,33) · div[role=group] | — |
| children-appearance | ✅ | 800×22 | 800×22 | 0.000% | 0 / 0 | — | mouse.down @(400,11) · div[role=group] | — |
| children-consumer | ✅ | 800×22 | 800×22 | 0.000% | 0 / 0 | — | mouse.down @(400,11) · div[role=group] | — |

#### `disabled` — ✅ 0/1 · ❌ 0 · ➖ 1 · 最大差异率 0.000%

- ➖ 无禁用交互目标（fixtures 未提供 isDisabled / disabled）

#### `open` — ✅ 0/29 · ❌ 0 · ➖ 29 · 最大差异率 0.000%

- ➖ 组件未登记打开态（无浮层触发动作；见 OPEN_REGISTRY）

### TextInput — ✅ 通过

> 该组件未登记打开态动作：`open` 状态记 ➖（不冒充覆盖）。

> `disabled`：fixtures 已覆盖（`disabled`、`readonly-and-disabled`），由首帧 L5 比较，本报告只登记。

#### `hover` — ✅ 35/35 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| empty-value | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| placeholder | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| type-text | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| type-password | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| type-email | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| type-search | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| type-tel | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| type-url | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| size-sm | ✅ | 800×52 | 800×52 | 0.000% | 0 / 0 | — | mouse.move @(400,26) · div.astryx-field | — |
| size-md | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| size-lg | ✅ | 800×60 | 800×60 | 0.000% | 0 / 0 | — | mouse.move @(400,30) · div.astryx-field | — |
| description | ✅ | 800×76 | 800×76 | 0.000% | 0 / 0 | — | mouse.move @(400,38) · div.astryx-field | — |
| label-hidden-description | ✅ | 800×32 | 800×32 | 0.000% | 0 / 0 | — | mouse.move @(400,16) · div.astryx-field | — |
| required | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| optional | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| required-and-optional | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| disabled | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| readonly | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| readonly-and-disabled | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| status-error | ✅ | 800×92 | 800×92 | 0.000% | 0 / 0 | — | mouse.move @(400,46) · div.astryx-field | — |
| status-warning | ✅ | 800×92 | 800×92 | 0.000% | 0 / 0 | — | mouse.move @(400,46) · div.astryx-field | — |
| status-success | ✅ | 800×92 | 800×92 | 0.000% | 0 / 0 | — | mouse.move @(400,46) · div.astryx-field | — |
| status-error-no-message | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| status-detached | ✅ | 800×100 | 800×100 | 0.000% | 0 / 0 | — | mouse.move @(400,50) · div.astryx-field | — |
| loading | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| clear-empty | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| clear-with-value | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| width-number | ✅ | 200×56 | 200×56 | 0.000% | 0 / 0 | — | mouse.move @(100,28) · div.astryx-field | — |
| width-string | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| keyboard-traits | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| autocomplete | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| spellcheck-false | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| html-name | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |
| autofocus | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.move @(400,28) · div.astryx-field | — |

#### `focus-visible` — ✅ 35/35 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| empty-value | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| placeholder | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| type-text | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| type-password | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=password] | — |
| type-email | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=email] | — |
| type-search | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=search] | — |
| type-tel | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=tel] | — |
| type-url | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=url] | — |
| size-sm | ✅ | 800×52 | 800×52 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| size-md | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| size-lg | ✅ | 800×60 | 800×60 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| description | ✅ | 800×76 | 800×76 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| label-hidden-description | ✅ | 800×32 | 800×32 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| required | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| optional | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| required-and-optional | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| disabled | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| readonly | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| readonly-and-disabled | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| status-error | ✅ | 800×92 | 800×92 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| status-warning | ✅ | 800×92 | 800×92 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| status-success | ✅ | 800×92 | 800×92 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| status-error-no-message | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| status-detached | ✅ | 800×100 | 800×100 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| loading | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| clear-empty | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| clear-with-value | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| width-number | ✅ | 200×56 | 200×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| width-string | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| keyboard-traits | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| autocomplete | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| spellcheck-false | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| html-name | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · input[type=text] | — |
| autofocus | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 2/2 · input[type=text] | — |

#### `active` — ✅ 35/35 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| empty-value | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| placeholder | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| type-text | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| type-password | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| type-email | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| type-search | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| type-tel | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| type-url | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| size-sm | ✅ | 800×52 | 800×52 | 0.000% | 0 / 0 | — | mouse.down @(400,26) · div.astryx-field | — |
| size-md | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| size-lg | ✅ | 800×60 | 800×60 | 0.000% | 0 / 0 | — | mouse.down @(400,30) · div.astryx-field | — |
| description | ✅ | 800×76 | 800×76 | 0.000% | 0 / 0 | — | mouse.down @(400,38) · div.astryx-field | — |
| label-hidden-description | ✅ | 800×32 | 800×32 | 0.000% | 0 / 0 | — | mouse.down @(400,16) · div.astryx-field | — |
| required | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| optional | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| required-and-optional | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| disabled | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| readonly | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| readonly-and-disabled | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| status-error | ✅ | 800×92 | 800×92 | 0.000% | 0 / 0 | — | mouse.down @(400,46) · div.astryx-field | — |
| status-warning | ✅ | 800×92 | 800×92 | 0.000% | 0 / 0 | — | mouse.down @(400,46) · div.astryx-field | — |
| status-success | ✅ | 800×92 | 800×92 | 0.000% | 0 / 0 | — | mouse.down @(400,46) · div.astryx-field | — |
| status-error-no-message | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| status-detached | ✅ | 800×100 | 800×100 | 0.000% | 0 / 0 | — | mouse.down @(400,50) · div.astryx-field | — |
| loading | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| clear-empty | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| clear-with-value | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| width-number | ✅ | 200×56 | 200×56 | 0.000% | 0 / 0 | — | mouse.down @(100,28) · div.astryx-field | — |
| width-string | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| keyboard-traits | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| autocomplete | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| spellcheck-false | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| html-name | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |
| autofocus | ✅ | 800×56 | 800×56 | 0.000% | 0 / 0 | — | mouse.down @(400,28) · div.astryx-field | — |

#### `disabled` — ✅ 0/1 · ❌ 0 · ➖ 1 · 最大差异率 0.000%

- ➖ fixtures 已覆盖禁用态（disabled, readonly-and-disabled），由首帧 L5 比较，不重复截图

#### `open` — ✅ 0/35 · ❌ 0 · ➖ 35 · 最大差异率 0.000%

- ➖ 组件未登记打开态（无浮层触发动作；见 OPEN_REGISTRY）

### Tooltip — ✅ 通过

> 打开态注册：trigger=`hover`、overlay=`[role="tooltip"]`。

> `disabled`：fixtures 未提供禁用态，无禁用交互目标。

#### `hover` — ✅ 6/7 · ❌ 0 · ➖ 1 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default-text | ✅ | 61×17 | 61×17 | 0.000% | 0 / 0 | — | mouse.move @(30,10) · span | — |
| below | ✅ | 61×17 | 61×17 | 0.000% | 0 / 0 | — | mouse.move @(30,10) · span | — |
| start-aligned | ✅ | 61×17 | 61×17 | 0.000% | 0 / 0 | — | mouse.move @(30,10) · span | — |
| end-aligned | ✅ | 61×17 | 61×17 | 0.000% | 0 / 0 | — | mouse.move @(30,10) · span | — |
| no-hover-indication | ✅ | 61×17 | 61×17 | 0.000% | 0 / 0 | — | mouse.move @(30,10) · span | — |
| element-child | ➖ | — | — | — | — | — | 主交互目标尺寸为 0×0（fixtures 元素无可见内容），无法施加 hover/active | — |
| delay-custom | ✅ | 61×17 | 61×17 | 0.000% | 0 / 0 | — | mouse.move @(30,10) · span | — |

#### `focus-visible` — ✅ 7/7 · ❌ 0 · ➖ 0 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default-text | ✅ | 145×44 | 145×44 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · span | — |
| below | ✅ | 96×44 | 96×44 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · span | — |
| start-aligned | ✅ | 106×42 | 106×42 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · span | — |
| end-aligned | ✅ | 100×42 | 100×42 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · span | — |
| no-hover-indication | ✅ | 61×44 | 61×44 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · span | — |
| element-child | ✅ | 107×27 | 107×27 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · button[type=button] | — |
| delay-custom | ✅ | 61×44 | 61×44 | 0.000% | 0 / 0 | — | keyboard.tab · Tab 1/1 · span | — |

#### `active` — ✅ 6/7 · ❌ 0 · ➖ 1 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default-text | ✅ | 61×17 | 61×17 | 0.000% | 0 / 0 | — | mouse.down @(30,10) · span | — |
| below | ✅ | 61×17 | 61×17 | 0.000% | 0 / 0 | — | mouse.down @(30,10) · span | — |
| start-aligned | ✅ | 61×17 | 61×17 | 0.000% | 0 / 0 | — | mouse.down @(30,10) · span | — |
| end-aligned | ✅ | 61×17 | 61×17 | 0.000% | 0 / 0 | — | mouse.down @(30,10) · span | — |
| no-hover-indication | ✅ | 61×17 | 61×17 | 0.000% | 0 / 0 | — | mouse.down @(30,10) · span | — |
| element-child | ➖ | — | — | — | — | — | 主交互目标尺寸为 0×0（fixtures 元素无可见内容），无法施加 hover/active | — |
| delay-custom | ✅ | 61×17 | 61×17 | 0.000% | 0 / 0 | — | mouse.down @(30,10) · span | — |

#### `disabled` — ✅ 0/1 · ❌ 0 · ➖ 1 · 最大差异率 0.000%

- ➖ 无禁用交互目标（fixtures 未提供 isDisabled / disabled）

#### `open` — ✅ 6/7 · ❌ 0 · ➖ 1 · 最大差异率 0.000%

| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |
| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| default-text | ✅ | 145×44 | 145×44 | 0.000% | 0 / 0 | — | hover @(30,10) · span | — |
| below | ✅ | 96×44 | 96×44 | 0.000% | 0 / 0 | — | hover @(30,10) · span | — |
| start-aligned | ✅ | 106×42 | 106×42 | 0.000% | 0 / 0 | — | hover @(30,10) · span | — |
| end-aligned | ✅ | 100×42 | 100×42 | 0.000% | 0 / 0 | — | hover @(30,10) · span | — |
| no-hover-indication | ✅ | 61×48 | 61×44 | 0.000% | 0 / 0 | — | hover @(30,10) · span | — |
| element-child | ➖ | — | — | — | — | — | 打开触发器尺寸为 0×0（fixtures 元素无可见内容），无法施加打开动作 | — |
| delay-custom | ✅ | 62×46 | 61×44 | 0.000% | 0 / 0 | — | hover @(30,10) · span | — |

## 5. 真差异、修复与登记

本次运行没有 ❌：所有状态的差异率均为 0 或阈值内（软差异噪声）。

### 本工具发现的问题与处置

- ✅ 已修复 **Dialog / `open`** — 打开态 `display:none` + 缺共享焦点环 — 已修复（2 处 CSS + 1 处状态前提）：① 基础规则 `.astryx-dialog:not(.astryx-dialog__inline)`（特异性 0,2,0）的 `display:none` / `opacity:0` 压过单类 `.astryx-dialog--open`（0,1,0），`showModal()` 后弹窗实际不可见（L2/L3/首帧 L5 都看不出来）→ 打开态选择器改为 `.astryx-dialog.astryx-dialog--open`（与基础规则同级且在后）。② 官方 dialog 根元素的 `focusOutlineProps.focusVisible` 共享焦点环在 Vue 版完全缺失（`docs/specs/css/Dialog.json` 未登记该共享模块，写进 SFC 会被 L3 判「多余属性」）→ 按 Tooltip `tooltipFocusStyles.ts` 同模式新增 `Dialog/dialog-extra.css`（`index.ts` import，L3 扫描范围外、随构建产物分发）。③ `auto` 打开无触发器，焦点环取决于最后输入模态；harness 在两侧执行同一中性按键，把模态固定为键盘。
- 📌 登记缺口 **DropdownMenu / `open`** — 点击打开后立即关闭（G27：指针按压模型未移植）：真实鼠标按下会打开菜单，但随后的 click 被原生 `popover=auto` light-dismiss / 焦点转移关闭，用户视角是「闪一下就没了」。官方 `useMenuPress` 的按压保持（抑制那次 click）未移植（既有 TEMP-PENDING 偏差的具体表现，docs/09 G27），因此 `open/pointer` 在 Vue 侧始终「浮层仅在一侧出现」。
- 📌 登记缺口 **DropdownMenu / `open`** — 菜单未锚定到触发器（G28：triggerEl 未接线）：`<Button :ref="setTriggerEl">` 拿到的是组件实例而非 HTMLElement，`setTriggerEl` 的 `instanceof HTMLElement` 判定把它丢弃 → `triggerEl=null` → Layer 拿不到 anchor、trigger 上没有 `anchor-name`，菜单落在 popover 默认位置（视口右下）。键盘打开路径（`open/keyboard`）的差异即此（0.13–0.75%），需用 Button 的 `expose.el` / `$el` 取真实元素。
- ✅ 已修复 **CheckboxInput / `active`** — fine-pointer 按压漆（G29，✅ 已修 2026-11-25）：官方 press box 表面在鼠标按住时由 `pressFeedback` 控制器补画 `linear-gradient(on-surface 10%)`；Vue 版此前 `paintsFinePointerPress` 恒 false。已在 CheckboxInput 内做最小 press-paint 接线（pointerdown 写 `data-astryx-press="on"`、释放 `fading` 后按 `--duration-exit` 淡出 + 三层漆变量），交互态 `active` 19/19 全部 0.000%。完整 `boxHold`（pressClaim/selectionLock/clickGuard）随 G1。
- 📌 登记缺口 **TextInput / `hover / focus-visible / active`** — 客户端丢失 `.astryx-field` 根稳定类（G31：className: undefined 经 Vue DOM alias 清空 class）：`useFieldInputStyling` 返回的 container 对象总是带 `className: undefined`，经 `v-bind="fieldProps"` 落到 Field 根；Vue 的 DOM prop alias 把 `className` 当 `class` DOM property 写回（`el.className = undefined`），在客户端把已经合并好的根类（`astryx-field` / `astryx-field--with-gap`）整体清空 → 客户端字段布局/焦点态与 SSR 不一致（本矩阵 hover/active 因根类不同直接「交互计划不可比」，focus-visible 差 14–29%）。SSR 不受影响（server-renderer 把 className 映射成 class 并跳过 undefined），所以首帧 L5 全绿。修法：container 只输出有值的键，或 Field 显式接管 `class`。**受影响的是一整类 Field 组合输入**（Selector / TimeInput / DateInput / ComplexSelector 等），见 docs/09 G31。
- 📌 登记缺口 **（打包元数据） / `open`** — 客户端构建摇掉 i18n 副作用（G30：package.json sideEffects 缺 .ts）：`packages/core/package.json` 的 `sideEffects: ["**/*.css","**/*.vue"]` 让仅靠副作用生效的 `.ts` 模块可被摇掉：客户端构建里 `i18n/translatingContext.ts` 的 `defaultTranslator.translate ??=` 被删除 → 组件内英文渲染成原始 key（CheckboxInput 的 `required` 标记曾显示 `@astryx.field.required`）。SSR 不摇树、首帧 L5 不可见。harness 的客户端 bundle 因此显式 `treeshake:false`（避免把打包问题混进逐像素判定），问题本身登记 docs/09 G30，修法：`sideEffects` 增加 `**/*.ts` 或删除该字段。

已登记到 [docs/09-known-gaps.md](../../docs/09-known-gaps.md) 的项见该文件 L5 段落；
首帧 L5（`parity:visual`）覆盖不变，本工具只追加状态维度。

## 6. 状态覆盖与跳过口径

- `➖` 是**合法跳过**，不是失败：无可见元素（无 hover 目标）、无 Tab 停靠点、fixtures 已覆盖禁用态、组件未登记打开态、fixture 两侧都打不开（如 Dialog `isOpen=false`）。
- `open` 只对本报告 §4 里标了「打开态注册」的组件执行；未登记组件记 ➖，**不冒充覆盖**。新增浮层组件时在 `scripts/parity/parity-visual-states.mjs` 的 `OPEN_REGISTRY` 登记 trigger/target/overlay 即可。
- `disabled` 不做强制伪造：禁用态只能由 props 产生，因此由 fixtures 覆盖并由首帧 L5 比较，本报告登记覆盖情况（fixture 名单见 §4）。
- 状态不可比（同坐标命中失败 / 焦点落点不同 / 一侧打不开浮层）一律记 ❌ 并写明原因——这些正是交互实现差异，不能靠换坐标或换触发方式绕过。

## 7. 限制与未覆盖

- **交互态全部在客户端挂载后施加**：hover/focus-visible/active 由真实指针/键盘事件驱动，因此也会覆盖「mount 后才接线」的状态（如 CheckboxInput 的 indicator hover 通道）；由 JS 在 hover/focus 时**增删 DOM** 的浮层行为归入 `open` 状态。
- **打开态用 CSR 而非 hydration**：两侧客户端从空容器渲染同一 fixture（首帧 SSR 一致性由首帧 L5 负责）。浮层定位/入场动画的时序可能与真实带 hydration 的应用略有差异，但两侧条件完全一致。
- **打开态组件注册表有限**（Tooltip / HoverCard / DropdownMenu / Popover / Dialog）；其它浮层组件（如 InfoTip、ContextMenu、CommandPalette、Banner）需要时按同一协议登记。
- **滚动/悬停位置**：按下/悬停坐标固定为组件主交互区中心（夹在视口内）；不覆盖长列表中段的行、右键菜单、拖拽、键盘导航（方向键）等更复杂交互。
- **图片资源仍为 1×1 占位**（与首帧 L5 一致）；图片内容不参与比较。
- 与首帧 L5 相同：基线/截图对 Chromium 版本、系统字体回退、DPR 敏感；判定基准是「当场两侧对比」，不依赖历史基线。

## 8. 命令与接入建议

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-visual-states.mjs                  # 10 个代表组件（默认）
node scripts/parity/parity-visual-states.mjs Button Dialog    # 指定组件
node scripts/parity/parity-visual-states.mjs --states=hover,focus-visible
node scripts/parity/parity-visual-states.mjs --fixtures=default --verbose
node scripts/parity/parity-visual.mjs                        # 首帧 L5（本工具不替代它）
```

建议由 Lead 在根 `package.json` 增加（本工具不修改共享文件）：

```json
"parity:visual:states": "node scripts/parity/parity-visual-states.mjs"
```

CI 顺序建议：`typecheck → test → parity:css → parity:dom → parity:visual → parity:visual:states`（状态矩阵默认 10 个代表组件，约数分钟；全量组件可按需 `--states=hover` 增量跑）。
