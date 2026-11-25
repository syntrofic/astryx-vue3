# Top Nav Mega Menu Featured Card

> 状态：**todo** · Tier 5 · 应用骨架与数据 · 官方分类：Navigation / Navigation · 官方源码 `TopNav`（3651 行）

Standard featured card for the TopNavMegaMenu featured slot. Provides a consistent card with optional image, title, description, and CTA link.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `string` | ✅ | `` | Card title. |
| `description` | `string` |  | `` | Description text below the title. |
| `image` | `string` |  | `` | Optional image URL displayed above the body. |
| `imageAlt` | `string` |  | `` | Alt text for the image. When omitted, the image is explicitly decorative (alt="", role="presentation", aria-hidden), usually correct since the card already has a visible title. Provide it only when the image conveys information beyond the title and description. |
| `linkLabel` | `string` |  | `` | CTA link text. |
| `linkHref` | `string` |  | `` | CTA link URL. |
| `children` | `ReactNode` |  | `` | Custom content rendered below the standard body. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# TopNavMegaMenuFeaturedCard 一致性报告

- 官方来源：`packages/core/src/TopNav/TopNavMegaMenuFeaturedCard.tsx`（206 行）+ 同名 `doc.mjs`
- Vue 实现：`packages/core/src/components/TopNav/TopNavMegaMenuFeaturedCard.vue`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅
- 覆盖：fixtures 5 条（title-only / full / image-decorative / image-with-alt / with-link）；
  单测 4 例（标题、装饰图片、alt 图片、CTA + 箭头）。
- 已对齐：`themeProps('top-nav-mega-menu-featured-card')`、可选 `<img>`（无 `imageAlt`
  时 `alt=""` + `role="presentation"` + `aria-hidden`，同 Avatar 的装饰图规则）、
  body（title/description/CTA）、CTA 的 `pickCloses` 关闭面板、箭头 `→` 与
  `[dir="rtl"]` 镜像、children 追加内容。

## 已登记偏差

| 位置 | 偏差 | 原因 | 影响 |
| --- | --- | --- | --- |
| `rtlStyles.mirror` | 用 `[dir="rtl"] .…__link-arrow { transform: scaleX(-1) }` 等价实现 | StyleX 的 RTL 逻辑属性编译产物无法逐字节复刻 | 视觉一致 |
| children 投影 | ReactNode children → 默认插槽 / `children` prop（VNode） | Vue 惯用映射（ADR-5） | 无 |

## 未覆盖/后续

- 无（组件纯静态渲染）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。