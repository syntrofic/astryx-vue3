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
