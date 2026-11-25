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
