# Thumbnail 一致性报告

- 官方来源：`packages/core/src/Thumbnail/Thumbnail.tsx`（579 行）+ `Thumbnail.doc.mjs` + `index.ts`
- Vue 实现：`packages/core/src/components/Thumbnail/`
- 历史结果：**DOM ✅ / 样式 ✅（2 条引号归一化 ⚠️）/ 行为 ✅**。本次源码已接共享显隐、忙碌播报和本地化，待验收。
- 覆盖：`Thumbnail.fixtures.ts` 10 条；图片成功、无 src 占位、无 alt 装饰性、isLoading 无/有 src、
  isDisabled、label+alt / label-only / alt-only 命名、data-testid/className
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs Thumbnail` → fixtures ✅ 10 / ❌ 0
  - `node scripts/parity/parity-css.mjs Thumbnail` → keys 12 · ✅ 10 · ⚠️ 2 · ❌ 0 · 多余属性 0
  - `node_modules/.bin/vitest run packages/core/src/components/Thumbnail` → 18/18 ✅

## DOM / 回退一致性

- 根 `role="group"` + `aria-label`：`label && alt` → `label — alt`；否则 label ?? alt ?? "Thumbnail" ✅
- 图片成功：`<img src alt>` + `astryx-thumbnail__inset-border`（1px inset 边框）✅
- 无 src / error：占位剪影 SVG（24×24 + 官方 path）✅
- 无 alt：`alt=""` + `role="presentation"` + `aria-hidden="true"`（装饰性）✅
- isLoading 且无 src：Skeleton（`aria-hidden` + 100% 尺寸 + radius 2）✅；
  isLoading 且有 src：图片 + 上传遮罩 + `<Spinner size="sm" shade="onMedia" aria-hidden>` ✅
- label 存在：整个缩略图包在 Tooltip 元素触发器内（display:contents 包裹 + 官方 `<template>` 占位由 Tooltip 产出）✅

## 样式映射（逐条照抄官方 `stylex.create`）

| 官方 key | 要点 |
| --- | --- |
| `root` | relative / inline-flex column / `width: 64px` / `flex-shrink: 0` / `isolation: isolate` |
| `imageContainer` | relative / 100% / `aspect-ratio: 1` / `--radius-element` / overflow hidden / `--color-neutral` |
| `image` / `insetBorder` / `placeholder` | 100% + `object-fit: cover`；inset 1px 边框；占位 flex 居中 + `--color-icon-secondary` |
| `interactive` / `interactiveButton` | cursor pointer/default + 打开按钮铺满容器 |
| `overlay` | `::after` 透明层：`--_press-overlay` 三值（transparent/pressed/hover）、transition-property/duration/timing 全部条件值、`--_press-paint-image` 按压图像 |
| `removeSlot` / `removeButtonOverrides` | 右上角绝对定位；`--_button-radius`、20px 高/宽、`--color-overlay` + `--color-on-dark`、`--_thumbnail-hit-inset` 0px/-2px、`::after` 命中区 |
| `disabled` / `uploadOverlay` | opacity 0.5 + pointer-events none；遮罩 + `--color-overlay` + 圆角继承 |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| `content: ''` 值 ⚠️ | parity 工具把官方 spec 的 `""` 归一化为空串，我们的原始值为 `''`（CSS 语义相同） | 纯归一化差异；`::after` 内容一致 |
| 内部类 `astryx-thumbnail__*` | ADR-1 | 不承诺稳定；主题契约在 `.astryx-thumbnail` 稳定类 |

## 未覆盖 / 后续

- `onClick`（可交互 Open 分支）与 `onRemove`（删除按钮）：函数 prop 不可 JSON 序列化，未纳入 parity fixtures；
  由 `Thumbnail.test.ts` 覆盖（Open 按钮 aria-label / inert 状态 / 删除回调与 stopPropagation / disabled）。
- 触摸 press 层的视觉（`data-astryx-press` 状态）由单测 + composables 测试覆盖。
