# SnapPaging 一致性报告

官方基线为 Astryx v0.7.17 的 `SnapPaging/SnapPaging.ts`、`SnapPaging/snapPagingValue.ts`、`hooks/usePager.ts` 和手势与运动模块。

## 当前源码

| 路径 | 实现 |
| --- | --- |
| 包入口 | `@syntrofic/core/SnapPaging` 和根入口提供 `useSnapPaging`、`SnapPaging` 与 `SnapPagingOptions`。值品牌在同一页面的 Vue Core 副本间共享。 |
| 分页与捕获 | Carousel 与 Lightbox 使用共享 pager。触摸和笔的横向分页、连续触控板输入和按住截停由 GestureHost 仲裁。鼠标离散滚轮和未认领方向保留浏览器行为。 |
| 持有与归还 | 接管时冻结行滚动值，子项使用共享 animator 移动，滚动边缘按呈现位置更新。结束时清理平移、恢复原生 snap，再报告最终滚动值。已移除的子项也会清理。 |
| 停止点 | 支持按屏或按 item，继续使用官方末页合并和 native snap skip。窗口与子项尺寸变化进入 pager 的重测和重定向。 |
| 减少动态效果 | 共享 animator 按触摸释放和指针模式决定交叉淡化或立即归位。 |

Vue 将新的 `pages` 用作后续测量和分页。滚动边缘使用共享溢出观测，隐藏容器延后读取布局。Vue 响应式状态先更新，DOM 在下一次微任务提交。

## 待核验

- 真机触控板惯性、浏览器触摸滚动竞争、RTL 实际布局和减少动态效果的逐帧交接。
- 旧的 `Carousel/gestures.ts` 路径仅用于历史内核用例。当前组件经 `composables/pagerController.ts` 接入共享宿主，目前只核对了源码。

## 历史验收（2026-11-24）

以下结果早于共享 pager 与合成器迁移。

```bash
node_modules/.bin/vitest run packages/core/src/components/Carousel
# Test Files 2 passed · Tests 45 passed
#  - Carousel.test.ts 19（原有 19 条，其中 1 条 SnapPaging 用例改为按每帧动画断言）
#  - snapPaging.test.ts 26（本次新增：运动数学 7 / 速度滤波与 wheel 3 / 指针手势 5 /
#    触控板 wheel 2 / held-row 与 settle 6 / Carousel 集成 3）

node scripts/parity/parity-dom.mjs Carousel        # fixtures ✅ 28 / ❌ 0
node scripts/parity/parity-css.mjs Carousel        # keys 31 · ✅ 31 · ⚠️ 0 · ❌ 0
node scripts/audit-contract.mjs                    # ❌ 0 个阻塞项（Carousel ✅）
```
