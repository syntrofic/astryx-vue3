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
