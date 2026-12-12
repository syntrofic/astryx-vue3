# Section 一致性报告

## Astryx 0.7.23 复核

- 传入 `minHeight`（包括 0）时，外层切为纵向 flex 布局，内层以 `flex-grow: 1` 填充背景。内层最小高度为 0，外层的高度上限仍能限制内部容器。
- 未提供最小高度时保持原有块布局，避免改变子元素外边距和浮动行为。动态尺寸继续使用 ADR-4 的 CSS 变量，样式审计仅此处有动态值提示。
- `Section.test.ts` 覆盖初始状态、设为 0、撤销属性。

## 历史移植记录

- 官方来源：`@astryxdesign/core@0.7.17`
  - `packages/core/src/Section/Section.tsx`（365 行）
  - `packages/core/src/Section/index.ts`（`SectionVariantMap`）
  - `Section.doc.mjs`
  - 依赖的共享样式：`Layout/container.stylex.ts`（635 行）、`Layout/padding.stylex.ts`、
    `Layout/containerBlockBleed.stylex.ts`
- Vue 实现：`packages/core/src/components/Section/`
  （`Section.vue` / `Section.types.ts` / `container.css` / `Section.fixtures.ts` /
  `Section.test.ts` / `index.ts` / `README.md`）
- **结论：DOM ✅ / 样式 ✅（1 条 ⚠️ 已解释：ADR-4 动态 sizing）/ 行为 ✅**
- 覆盖：fixtures **27** 条；`variant` 3 值（含默认）；`dividers` 单边 4 值、组合 3 条、空数组；
  `padding` 缺省/0/2/4/10；`paddingInline`、`paddingBlock`、逐边覆盖、与默认组合；
  sizing 数字/字符串/仅 width；attrs/class/style；组合。组件单测 **11** 例。

## 验收记录（可复现）

```bash
export PATH=$REPO_ROOT/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs Section
#   Section（27 fixtures）✅ 27 / ❌ 0

node scripts/parity/parity-css.mjs Section
#   keys 10 · ✅ 9 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/Section/Section.test.ts
#   11 passed
```

## DOM 契约逐项核对（官方 SSR 实测 vs Vue SSR）

| 分支 | 官方 SSR | Vue SSR | 结果 |
| --- | --- | --- | --- |
| 默认 | `<div class="…原子类"><div class="astryx-section …原子类" data-variant="section">` | `<div class="astryx-section__outer"><div class="astryx-section astryx-section__inner astryx-section__container astryx-section__container-theme-default" data-variant="section">` | ✅（根元素无稳定类、无 style；内层稳定类 + data-variant 总是输出；内部类被 parity 归一化忽略） |
| `variant` 三值 | 内层 `data-variant` | 同 | ✅ |
| `dividers` | 加原子类（无 data） | 加内部类 `astryx-section__divider-*` | ✅ |
| `padding` 缺省 | 容器变量类（无 inline style） | `astryx-section__container-theme-default` | ✅ |
| 显式 `padding` / 覆盖 | 容器变量类（无 inline style / data） | 内部类（变量集） | ✅ |
| sizing | 外层 `style="--x-width:300px;…"`，无 sizing 时无 `style` | 外层 `--astryx-section-*` 同名结构 | ✅（变量名归一化） |
| `className`/`style`/`id` | 外层承载；内层不继承 | 同 | ✅ |
| 调用方 `style` 覆盖 sizing | `--x-width:300px;width:10px`（内联 width 压过类） | 同结构 | ✅ |

> 官方 `Section.tsx` 的 DOM 是**两层**：外层只承载调用方 attrs / xstyle / sizing 变量 /
> 逃逸边距（`nestedStyles.outer`），内层才是 `themeProps('section', {variant})` 的稳定契约。
> 本实现逐项还原，不增加包裹元素。

## 样式声明（parity:css，10 个 style key）

| style key | 声明数 | 结果 |
| --- | --- | --- |
| `section` / `transparent` / `muted`（backgroundColor） | 各 1 | ✅ |
| `outer`（margin-inline-start/end/top/bottom） | 4 | ✅ |
| `inner`（4 个 `--container-padding-*` 归零 + height） | 5 | ✅ |
| `top` / `bottom` / `start` / `end`（1px solid `var(--color-border)`） | 各 3 | ✅ |
| `sizing`（dynamic：width/height/maxWidth/minHeight） | 4 | ⚠️ ADR-4 变量间接 |

### ⚠️ 明细：`dynamicStyles.sizing`

官方把 4 个尺寸编译为「类声明 `width: var(--x)` 等 + 内联变量」；Vue 版按 ADR-4 用
「可读变量 `--astryx-section-*` + `@layer astryx-base` 类规则」，逐属性条件化
（与 Center 同一做法）。parity:css 判 ⚠️（已批准模式）。`width`/`height` 等仍可被
消费者的无层 CSS 覆写（类规则的 `var()` 不会压过调用方内联声明）。

## 已登记偏差

1. **`container.css` 独立样式文件**：官方 Section.tsx 的容器 padding 声明来自
   `Layout/container.stylex.ts` + `Layout/padding.stylex.ts` +
   `Layout/containerBlockBleed.stylex.ts`，**不在组件自身 `stylex.create`** 里。
   parity:css 的官方声明集只抽取 `src/Section/`，若写进 `Section.vue` 的 `<style>`
   会被判「多余属性」❌。因此按独立 CSS（与 `Layout/layout.css` 同一做法）提供并由
   `index.ts` 引入；**共享 Layout 的 container 模块（w1-layout-a）落地后应迁移过去**。
   因为这些声明不参与声明级比对，本行作为工具盲区显式登记。
2. **内部类**：`astryx-section__outer` / `__inner` / `__container` /
   `__container-theme-default` / `__var-padding-*` / `__var-propagated-*` /
   `__override-*` / `__divider-*` / `__width` 等。官方是 StyleX 原子类（哈希、不稳定），
   parity:dom 归一化忽略；稳定契约只有 `astryx-section` + `data-variant`。
3. **sizing 变量名**：官方 `--x-width` → `--astryx-section-width`（ADR-1/4）。
4. **`xstyle`**：官方 StyleXStyles（条件键）→ 普通 CSS 对象/数组（ADR-5）。
5. **官方没有 `as` prop**：Section 根元素固定 `div`（两层结构）。需求描述里的「as」按
   官方源码为准，未新增。

## 级联正确性说明（不依赖样式表顺序）

`container.css` 的容器变量族用 `.astryx-section.astryx-section__*` 双类选择器（0,2,0），
压过 `.astryx-section__inner` 的 `--container-padding-*: 0px` 重置（0,1,0）与共享
`layout.css` 的单类规则；覆盖族（inline → block → block-start → block-end →
inline-start → inline-end）在同一文件内按官方应用顺序后写者胜。

## 未覆盖 / 后续

- **L5 视觉**：真实浏览器里嵌套 Section 的负边距逃逸、与 Table/Divider 全出血补偿的实际
  效果（本组件无 JS 交互逻辑）。
- **L4 主题层**：`--astryx-section-padding*` 主题令牌与 `data-variant` 覆盖需主题快照验证；
  `container-theme-default` 的 `var()` 链已逐字符对照 `container.stylex.ts`。
- `container.css` 的 `.astryx-section__*` 内部类长度较大（~500 行，机械生成），迁移到
  共享 Layout 时可与 Card/Dialog 共用同一套 container var 声明。
---

## L5 视觉回归（Wave 10，2026-11-24）

- 结果：`node scripts/parity/parity-visual.mjs Section` **27/27 ✅、最大差异率 0.000%**
  （修复前 5 条 ❌：`padding-inline` 1.009%、`padding-inline-start` 0.977%、
  `padding-block-start` / `padding-overrides-with-default` / `padding-per-edge` 尺寸不符）。
- 根因（跨组件级联 bug）：主题默认规则
  `.astryx-section.astryx-section__container.astryx-section__container-theme-default` 是
  **0,3,0**，而显式 padding 覆盖族 `.astryx-section.astryx-section__override-*` /
  `.astryx-section.astryx-section__var-padding-*` 只有 **0,2,0**。于是 `padding == null`
  （走 theme default）再叠加 `paddingInline/paddingBlock/paddingBlockStart…` 时，覆盖族设置的
  `--container-padding-*` 被主题默认值吃掉：实测所有覆盖都退回主题 section padding 12px。
  官方这些是同级 StyleX 原子、由注册顺序（padding.stylex.ts 先、Section 本地覆盖后）决定，
  与选择器特异性无关。
- 修法：`Section/container.css` 中 `var-padding-*`（11 个 step）与 `override-inline/block/
  block-start/block-end/inline-start/inline-end-*`（6 族 × 11 step，共 77 条）选择器补上
  `.astryx-section__container` 限定，统一提到 0,3,0；文件内既有顺序
  （container → theme default → var padding → inline → block → block-start → block-end →
  inline-start → inline-end）即官方优先序，改完显式覆盖生效。
  说明：这里用 3 类复合选择器是**有意为之**——对抗的是本文件里既有的 3 类
  theme-default 规则（它本身需压过 `.astryx-section__inner` 的 0,1,0 变量重置），
  不是去和主题层（`@layer astryx-theme`）拼特异性，符合 docs/02 §3 第 3 条的限制。
- 影响：`Toolbar` / `Table/TableSelectionToolbar` 等通过 Section 组合的组件同步受益
  （Toolbar 的 44 vs 56 尺寸差收敛为 44 vs 48，剩余属各自组件根因）；`parity:css Section`
  仍 0 ❌（仅 sizing 的 ADR-4 动态值 ⚠️）。Card 另有独立 `Card/container.css`，不受影响。
