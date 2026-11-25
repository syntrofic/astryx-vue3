# EmptyState 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的 `packages/core/src/EmptyState/EmptyState.tsx`（214 行）
  + `EmptyState.doc.mjs` + `index.ts`；无障碍行为源自
  `src/hooks/AnnounceRenderedText.tsx` + `src/hooks/useAnnounceRenderedText.ts`
  （内部客户端岛，服务端只渲染一个 div）
- Vue 实现：`packages/core/src/components/EmptyState/`
  （`EmptyState.vue` / `EmptyState.types.ts` / `EmptyState.fixtures.ts` / `EmptyState.test.ts` /
  `index.ts` / `README.md`）
- **结论：DOM ✅ / 样式 ✅ / 行为 ✅**
- 覆盖：fixtures **12** 条；`headingLevel` 1–6 全部值、`isCompact` 两分支、description 有/无、
  组合（compact + description + 自定义层级）、显式默认值。组件单测 22 例
  （SSR 结构 + 标题层级 + compact + icon/actions 插槽 + attrs/xstyle/ref + 播报 + 样式契约）。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs EmptyState
#   EmptyState（12 fixtures）→ fixtures ✅ 12 / ❌ 0

node scripts/parity/parity-css.mjs EmptyState
#   keys 9 · ✅ 9 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/EmptyState
#   22 passed
```

## style key 明细（9 个，全部 ✅）

| style key | 声明数 | 结果 |
| --- | --- | --- |
| `container`（flex 居中 + gap/padding 令牌） | 8 | ✅ |
| `containerCompact` | 3 | ✅ |
| `title`（margin/字体/字号/行高/颜色） | 6 | ✅ |
| `titleCompact` | 2 | ✅ |
| `description` | 6 | ✅ |
| `descriptionCompact` | 2 | ✅ |
| `textGroup`（flex 列 + max-width 360px） | 4 | ✅ |
| `actions`（flex 行 + gap + margin-top） | 5 | ✅ |
| `actionsCompact`（纵向） | 1 | ✅ |

官方硬编码 `max-width: 360px` 按契约 §3.4 照抄（非令牌）。

## DOM 验证要点

- 根元素 `astryx-empty-state`；`data-variant="compact"` **只在 compact 时输出**（`null` 不反射）——
  标题 `astryx-empty-state-title`、描述 `astryx-empty-state-description` 同样只在 compact 时
  输出 `data-variant`（12 条 fixtures 的 `data-variant` 数量与官方逐字符一致）；
- `headingLevel` 只改变标签（h1–h6），不改变视觉字号（字号由 `--text-large-size` 等固定；
  compact 时用 `--text-label-*` / `--text-supporting-*`）；
- icon 槽：`<div aria-hidden="true">` 装饰性包裹，位于文本组之前；actions 槽：内部 actions div，
  位于文本组之后；
- 文本组 / actions 的官方元素只有 StyleX 原子类（无稳定类）→ Vue 内部类
  `astryx-empty-state__text-group` / `__actions`（parity 归一化忽略）。

## 已登记偏差

1. **`icon` / `actions` → 具名插槽**：官方 `ReactNode` props 按 ADR-5 映射为 `#icon` / `#actions`
   插槽（ADR-5 的 children/ReactNode → slot 规则）。存在性用 `$slots.icon` / `$slots.actions`；
   官方 `isRenderable` 对「空 fragment / 渲染为空的元素」仍渲染包裹 div 的极端情况无法用 Vue
   插槽等价表达 → 未覆盖（见下）。
2. **渲染文本播报**复用 `useAnnounceRenderedText`。它读取块级文本，排除隐藏内容，并在水合、首屏加载及父级已有 live region 时保持静默。
3. **内部类**：`astryx-empty-state__text-group` / `__actions`（归一化忽略）；稳定契约逐字符一致。
4. **`xstyle` 语义**：官方 StyleXStyles（支持条件键）→ 普通 CSS 对象/数组（ADR-5 全局偏差）。
5. **`ref` 转发**：`defineExpose({el})`（单根组件）。
6. **`description` 的空值语义**：官方 `isRenderable` 排除 `null`/`undefined`/布尔/`''`；
   `description` 类型为 string，Vue 版排除 `''` 与 `undefined`（单测覆盖 `''` 不渲染）。

## 未覆盖 / 后续

- **`icon` / `actions` 的 parity:dom**：fixtures harness 只向两侧传默认插槽作为 children，
  无法表达 ReactNode props ↔ 具名插槽的映射 → 这两条分支由 `EmptyState.test.ts` 的 SSR
  DOM 断言覆盖（包裹元素/位置/aria-hidden 逐字符）。
- **播报行为**：live region 的文本、时机、去重需真实 AT/浏览器或对
  `composables/useAnnounce` 的模块级断言；本组件单测只验证「无组件内 live region DOM」与
  「内容更新不抛错、不重复渲染」。
- **L5 视觉**：图标尺寸、操作按钮布局、compact 纵向排列在真实浏览器中的表现。
- **`isRenderable` 的空 fragment 边界**（见偏差 1）。

## 备注（供 Lead / 工具链）

- 本组件是四个组件中唯一 parity:css 全 ✅ 的（无动态值、无 `content` 字面量）。
