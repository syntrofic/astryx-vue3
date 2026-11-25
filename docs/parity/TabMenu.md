# TabMenu 一致性报告

- 官方来源：`src/TabList/TabMenu.tsx`（487 行）+ `TabMenu.doc.mjs`
- Vue 实现：`packages/core/src/components/TabList/TabMenu.vue`
- 历史验收覆盖关闭态 DOM 和样式。展开菜单的共享交互随后补入。
- n/a 原因：官方 TabMenu 在 `TabList` 外调用 `useTabListContext()` 会抛错。
- 替代验证：组合 SSR 对照（trigger 属性 aria-haspopup/aria-expanded/aria-controls/tabindex、
  选中 option 的 trigger 文本与 indicator、Popover `<template>` 哨兵）与官方一致；
  `TabList.test.ts` 覆盖触发器的关闭态语义。
- 展开时通过 Popover 提供 `menu` 和 `menuitemradio`。焦点进入第一项，方向键移动单一 Tab 停靠点，Enter 和 Space 选择。Escape 关闭并归还焦点，Tab 先把焦点放回触发器，再交给浏览器继续导航。
- 菜单跟踪按住滑选、外部平移和溢出。可滚动菜单允许纵向平移及双指缩放，其余菜单只交给浏览器双指缩放。
- 本轮仅核对源码。浏览器关闭时序和打开态呈现仍待核对。
