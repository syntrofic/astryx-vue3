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
