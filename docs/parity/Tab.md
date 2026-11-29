# Tab 一致性报告

- 官方来源：`src/TabList/Tab.tsx`（492 行）+ `Tab.doc.mjs`
- Vue 实现：`packages/core/src/components/TabList/Tab.vue`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅；**parity:dom n/a**
- n/a 原因：官方 Tab 在 `TabList` 外调用 `useTabListContext()` 会抛错，harness 无法提供上下文。
- 替代验证：`TabList.test.ts` 覆盖 nav 模式（aria-current + href anchor）与 tabs 模式
  （role=tab / aria-selected 双值 / aria-controls / href 忽略）、label-hidden、indicator、点击选择；
  另以「官方 React SSR vs 本实现 Vue SSR」组合脚本逐节点对照（nav/tabs/href/label-hidden/disabled 全部一致）。
- 已登记偏差：见 `docs/parity/TabList.md`（TabMenu 下拉未移植、useListFocus 副本、focusin/focusout）。

## 主题 census 对齐（2026-11-29，press-release / 焦点环 / 命中带）

- 根元素组合官方同款：`focusOutlineStyles.focusVisible` + 未禁用时
  `interactionOverlayStyles.pressedAlpha`（按压强度变量与释放动画写在 tab 自身，
  hover 层继承涂装）。删除 .vue 内手写的 `--astryx-press-alpha`/`--_press-paint` 规则
  （共享类已含）。
- tab-extra.css 移除 `.astryx-tab` 的本地焦点环/`:focus:not(:focus-visible)` outline
   shorthand（官方无此规则，ring 由共享类承担）；删除触屏命中带 `::after`——官方
  TabList 家族不组合 touchHitAreaStyles（oracle tab 无 content/inset/pointer-events）。
