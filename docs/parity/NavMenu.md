# NavMenu 一致性报告

- 官方来源为固定版 `src/NavMenu/NavHeadingMenu.tsx`、`NavHeadingMenuItem.tsx` 和 `NavMenuContext.tsx`。
- Vue 组件在 `packages/core/src/components/NavMenu/`。菜单使用默认插槽，同时保留 `children` 属性。独立使用时提供菜单角色，嵌入导航标题时继承父级菜单语义。
- 两个组件各提供 4 条 SSR 对照用例。单测覆盖尺寸继承、键盘导航与激活、禁用链接行为。
- 2026-11-26 的验证结果为单测 10 条通过、SSR DOM 对照 8 条通过及 CSS 声明对照 10 个样式键通过。
