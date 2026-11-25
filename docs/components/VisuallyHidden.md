# VisuallyHidden

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：Utility / VisuallyHidden · 官方源码 `VisuallyHidden`（155 行）

Renders content in the accessibility tree while hiding it visually. Use for accessible names on icon-only controls, aria-live announcement regions, and supplementary screen-reader context. Deliberately has no styling props; the whole point is to stay invisible. `xstyle` is still accepted and ignored, only so code written against 0.7.2 keeps compiling; a planned minor removes it.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` |  | `` | Content exposed to assistive technology while hidden from sight. |
| `as` | `ElementType` |  | `'span'` | HTML tag to render as. Use a block element for live regions. |

**关键词**：`visually hidden`、`sr-only`、`screen reader`、`accessibility`、`a11y`、`aria-live`、`hidden label`、`assistive technology`

## Vue 用法

# VisuallyHidden

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/VisuallyHidden/VisuallyHidden.tsx`（155 行）+ `VisuallyHidden/index.ts` + `VisuallyHidden.doc.mjs`
- Vue 实现：`packages/core/src/components/VisuallyHidden/`

## DOM 契约（与官方 SSR 逐字符核对）

```html
<!-- <VisuallyHidden>hidden text</VisuallyHidden> -->
<span class="x10l6tqk x1i1rx1s …">hidden text</span>

<!-- <VisuallyHidden as="div" aria-live="polite" id="live">status</VisuallyHidden> -->
<div aria-live="polite" id="live" class="…">status</div>
```

| 属性 | 说明 |
| --- | --- |
| 稳定类名 | **无**：官方刻意不调用 `themeProps`，没有 `astryx-*` 稳定类，也没有主题面（`doc.mjs` 无 `theming`）。Vue 版遵守同一契约，只挂内部 clip 类 `astryx-visually-hidden__clip`（parity 归一化忽略内部类） |
| `aria-*` / `role` / `id` / `data-*` / 事件 | 原样透传（官方 `props` 在固定样式之前展开） |
| `class` / `style` | **被丢弃**：官方接口从 `BaseProps` 移除两者，运行期也从 rest 摘掉；Vue 版同样在 attrs 中过滤 |
| `xstyle` | 声明但**忽略**（官方为兼容 0.7.2 保留，计划 minor 移除） |

clip 方案（逐条照抄官方，不用 `clip-path` 等替代技术）：

```
position:absolute; width:1px; height:1px; margin:-1px; padding:0;
overflow:hidden; clip:rect(0, 0, 0, 0); white-space:nowrap; border-style:none;
inset-block-start:0; inset-inline-start:0; pointer-events:none; user-select:none;
```

## API 映射

| 官方 | Vue | 默认 |
| --- | --- | --- |
| `children` | 默认插槽 | |
| `as` | `as?: string \| Component` | `'span'` |
| `xstyle` | `xstyle?`（忽略） | — |
| `ref` | `defineExpose({el})` | |
| `className` / `style` | Vue attrs 中**丢弃** | — |

## 偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 无 `astryx-visually-hidden` 稳定类 | 官方本身没有（无 `themeProps` 调用、无主题面）；Vue 版需要内部类挂 clip 声明 | 与官方一致；不可能也不应该通过主题覆写 VisuallyHidden |
| `xstyle` 接受但忽略（普通 CSS 对象类型） | 官方同样忽略（仅类型兼容） | 无 |
| `ref` 用 `defineExpose({el})` | ADR-5 | `ref.value.el` |

## 示例

```vue
<!-- 图标按钮的可访问名 -->
<IconButton icon="trash">
  <VisuallyHidden>删除</VisuallyHidden>
</IconButton>

<!-- aria-live 播报区 -->
<VisuallyHidden as="div" aria-live="polite">
  {{ `已把「${task}」移到「${column}」` }}
</VisuallyHidden>
```

## 未覆盖 / 后续

- 无（官方无行为/hook；纯结构 + 固定样式）。

## 一致性

# VisuallyHidden 一致性报告

- 官方来源：`packages/core/src/VisuallyHidden/VisuallyHidden.tsx`（155 行）+ `src/VisuallyHidden/index.ts` + `src/VisuallyHidden/VisuallyHidden.doc.mjs`
- Vue 实现：`packages/core/src/components/VisuallyHidden/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**
- 覆盖：`VisuallyHidden.fixtures.ts` 6 条；variants：默认 span、as div/span、aria-live 区域、id、data-*/role
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs VisuallyHidden` → fixtures 6/6 ✅
  - `node scripts/parity/parity-css.mjs VisuallyHidden` → keys 1 · ✅ 1（13 declarations）· ❌ 0
  - `node_modules/.bin/vitest run packages/core/src/components/VisuallyHidden/VisuallyHidden.test.ts` → 6/6 ✅

## DOM 一致性

```html
<span class="x10l6tqk …">hidden text</span>
<div aria-live="polite" id="live" class="…">status</div>
```

- **无稳定类 / 无主题面**：官方刻意不调用 `themeProps`（`doc.mjs` 也无 `theming`），Vue 版同样不输出
  `astryx-visually-hidden` 稳定类，只挂内部 clip 类（parity 归一化忽略）✅
- `class` / `style` **被丢弃**（官方接口移除两者，运行期从 rest 摘掉；Vue 版过滤 attrs 中的 class/style）✅
- `xstyle` 声明但忽略 ✅
- `aria-*` / `role` / `id` / `data-*` / 事件原样透传 ✅
- `as` 默认 `span`，可换 `div` 等结构元素 ✅

## 样式映射（clip 方案，逐条照抄官方，不用 clip-path 替代）

| 官方 `styles.visuallyHidden` | 我们的声明 |
| --- | --- |
| `position: absolute` | 同 |
| `width: 1px` / `height: 1px` | 同 |
| `margin: -1px` / `padding: 0` | 同 |
| `overflow: hidden` | 同 |
| `clip: rect(0, 0, 0, 0)` | 同（为最广 AT/浏览器支持刻意用 `clip` 而非 `clip-path`） |
| `white-space: nowrap` | 同 |
| `border-style: none` | 同 |
| `inset-block-start: 0` / `inset-inline-start: 0` | 同（固定 1px 盒到左上角，防定位祖先暴露） |
| `pointer-events: none` / `user-select: none` | 同（不可点、不可选中） |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 无 `astryx-visually-hidden` 稳定类，仅内部 `astryx-visually-hidden__clip` | 官方本身没有稳定类/主题面；Vue 需要一个类挂固定声明 | 与官方行为一致（Theming 不适用） |
| `xstyle` 接受但忽略（普通 CSS 对象类型） | 官方同样忽略（仅类型兼容，计划 minor 移除） | 无 |

## 未覆盖 / 后续

- 无（官方无 hook/交互）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。