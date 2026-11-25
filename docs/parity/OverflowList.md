# OverflowList 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/OverflowList/`
  `OverflowList.tsx`（~470 行）+ `OverflowList.doc.mjs` + `index.ts`
- Vue 实现：`packages/core/src/components/OverflowList/`
- 结论：DOM ✅（8 fixtures）/ 样式 ✅（19 style keys，0 ❌ / 3 ⚠️）/ 行为 ⚠️（测量为最小实现）
- 覆盖：默认、gap 0/1、collapseFrom=start、minVisibleItems、maxVisibleItems、
  maxRows=2、behavior=observeParent（SSR 下两个容器都渲染全部子项）。
- 共享测量已接指示器宽度、多行行高及父容器观察。行高结合行数和间距限制可见区域。
  溢出集合改变时通知调用方。不同尺寸和方向下的实测结果待浏览器核验。
