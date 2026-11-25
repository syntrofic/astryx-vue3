# Code

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：Content / Code · 官方源码 `Code`（145 行）

Inline code element with a monospace font and muted background. Use it for short code references within prose.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` | ✅ | `` | The inline code content. |
| `color` | `'primary' \| 'secondary' \| 'inherit'` |  | `'primary'` | Text color. Use 'inherit' to take the surrounding text color. |
| `size` | `'inherit'` |  | `` | Set to 'inherit' to take the surrounding font size and line height. Omit it to use the code type-scale size. |
| `ref` | `React.Ref<HTMLElement>` |  | `` | Ref forwarded to the semantic code element. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization. Must be a stylex.create() value, not an inline style object like style={{}}. |
| `className` | `string` |  | `` | CSS class name for the root element. Prefer xstyle for styling. |
| `style` | `CSSProperties` |  | `` | Inline styles for the root element. Prefer xstyle for StyleX-optimized styling. |
| `data-testid` | `string` |  | `` | Test selector for automated testing frameworks. |

**关键词**：`inlinecode`、`monospace`

## Vue 用法

# Code（内联代码）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Code/)
> `src/Code/Code.tsx`（135 行）+ `Code.doc.mjs` + `index.ts`。
> 一致性报告：[docs/parity/Code.md](../../../../../docs/parity/Code.md)。

行内代码：语义 `<code dir="ltr">`、等宽字体、muted 背景、内边距与 radius 令牌。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Code.vue` | SFC：`<code dir="ltr">` + attrs 优先级合并 + `@layer astryx-base` 样式 |
| `Code.types.ts` | `CodeProps` / `CodeColor` / `CodeSize` |
| `Code.fixtures.ts` | parity:dom 输入，7 条 fixtures |
| `Code.test.ts` | 4 用例：SSR 结构 / dir / 颜色 / size=inherit / 调用方覆盖 dir |
| `index.ts` | 导出组件与类型 |

## API 映射

| 官方 | Vue 版 | 说明 |
| --- | --- | --- |
| `color?: 'primary' \| 'secondary' \| 'inherit'`（默认 primary） | `color` | 反射 `data-color` |
| `size?: 'inherit'` | `size` | 反射 `data-size`（仅传入时）；`inherit` 采用周围字号/行高 |
| `children: ReactNode` | **默认插槽** | |
| `dir="ltr"`（固定） | 模板 `dir="ltr"` | 调用方仍可经 attrs 覆盖（官方 `{...props}` 在 dir 之后） |
| `className` / `style` / `xstyle` / `data-*` / 原生事件 | attrs / props | 反射属性在 `{...props}` 之后展开 → 调用方同名 `data-*` 不覆盖反射值（官方语义） |

## DOM 契约

```html
<code dir="ltr" class="astryx-code" data-color="primary">const x = 1</code>
<code dir="ltr" class="astryx-code" data-color="secondary" data-size="inherit">pnpm typecheck</code>
```

## 偏差 / 未覆盖

- 无已知偏差（`xstyle` 语义为全局 ADR-5 偏差）。
- `data-testid` 等任意 `data-*` 经 attrs 透传（官方 `BaseProps` 允许）。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Code/Code.test.ts   # 4 passed
node scripts/parity/parity-dom.mjs Code   # ✅ 7/7
node scripts/parity/parity-css.mjs Code   # keys 5 · ✅ 5
```

## 一致性

# Code 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的 `packages/core/src/Code/Code.tsx`（135 行）、
  `Code.doc.mjs`、`index.ts`。
- Vue 实现：`packages/core/src/components/Code/`
  （`Code.vue` / `Code.types.ts` / `Code.fixtures.ts` / `Code.test.ts` / `index.ts` / `README.md`）。
- **结论：DOM ✅ / 样式 ✅ / 行为 ✅（无偏差）**

## 覆盖

- fixtures **7** 条：默认、color 3 个、size=inherit、color+size 组合、长 token（overflow-wrap）。
- 组件单测 **4** 例：SSR 元素/`dir="ltr"`/稳定类/data-color、全部 color、size=inherit、
  调用方 attrs 覆盖 `dir`（官方 `{...props}` 在固定 dir 之后）。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs Code
#   Code（7 fixtures）→ fixtures ✅ 7 / ❌ 0

node scripts/parity/parity-css.mjs Code
#   keys 5 · ✅ 5 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/Code/Code.test.ts
#   4 passed
```

L3 style key：`base`（9 声明）、`colorStyles.primary/secondary/inherit`、`sizeStyles.inherit` = 5 keys 全 ✅。

## DOM 契约

```html
<code dir="ltr" class="astryx-code" data-color="primary">const x = 1</code>
<code dir="ltr" class="astryx-code" data-color="secondary" data-size="inherit">pnpm typecheck</code>
```

- 稳定类 `.astryx-code` + `data-color`（始终）/ `data-size`（仅传入，官方 `themeProps('code', …)`）；
- 反射属性在 `{...props}` 之后展开 → 调用方同名 `data-*` 不覆盖反射值（官方语义）；
- `dir="ltr"` 在模板中最先展开 → 调用方可覆盖（官方 `{...props}` 在 dir 之后）。

## 已登记偏差

- 无（`xstyle` 为全局 ADR-5 偏差：官方 StyleXStyles → Vue 普通 CSS 对象/数组）。

## 未覆盖

- 无。`data-testid` 等任意 `data-*` 由 attrs 透传（官方 `BaseProps` 允许），不在此处单测。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。