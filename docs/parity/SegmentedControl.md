# SegmentedControl / SegmentedControlItem 一致性报告

- 官方来源为 `src/SegmentedControl/` 下的 `SegmentedControl.tsx`、`SegmentedControlItem.tsx`、`SegmentedControlContext.ts`、`useSegmentedSelectionMotion.ts` 和 `useSegmentedTouchTracking.ts`。
- Vue 实现位于 `packages/core/src/components/SegmentedControl/`。
- PressTracker 和横向 Pan 负责按压跟踪。触摸命中区域使用呈现几何、每段命中带和禁用邻项；释放通过原生或补发点击提交，保留调用方取消点击的能力。Escape 与浏览器滚动接管会取消提交。键盘仍使用组内方向键和 Home/End 导航。
- 支持伪元素动画时，粗指针的平移、尺寸抬升和回位以及细指针的主题过渡由共享合成器处理。切换到新段时，当前速度换算到新的镜片尺寸。位置使用选择弹簧，已抬升的尺寸使用抬升弹簧回位。镜片抬升时使用主题的低层级阴影。老浏览器使用 rAF 几何回退。
- 标题颜色按镜片中心和官方迟滞阈值切换。减少动态效果时，两个伪元素交叉淡化。中断时会读取当前入场层的动画进度，让退出层从对应的透明度继续。
- 键盘聚焦进入可用组时复用横向导航提示。整组禁用且有原因时，悬停或聚焦显示 Tooltip，组及各选项合并调用方提供的描述 ID 与禁用原因 ID。SegmentedControlItem 的 DOM 在组合用例中核对，官方组件依赖 SegmentedControl 的上下文。
- 三种尺寸的单段高度至少容纳一行文本。Chromium 中把行高设为 52px 时，三种尺寸的计算高度均为 52px。9 个 SSR 用例和 21 组样式声明通过。
