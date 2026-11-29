# RadioListItem（单选组行）

> 官方来源：`.reference/.../src/RadioList/RadioListItem.tsx`（440 行）。
> 一致性报告：[docs/parity/RadioListItem.md](../../../../../docs/parity/RadioListItem.md)。

`RadioList` 的选项行：组合 `Item`（官方直接组合 `Item`）得到
`div.astryx-item.astryx-radio-list-item` 行 + 原生 `<input type="radio">` +
`astryx-radio-indicator` + 可见标签/描述/endContent。**本组件不再内联复刻行布局/行点击逻辑。**

- **props**：`label` / `ariaLabel` / `value`（必填）/ `description` / `isDisabled` /
  `startContent` / `endContent` / `align`（类型见 `RadioList.types.ts`）。
- **插槽**：默认/`label` = 富标签；`description` / `start-content` / `end-content`。
- **行为**：必须在 `RadioList` 内使用（否则抛错，官方同款）；行点击经 Item 委托给 radio
  （行内唯一 tab stop）；`aria-labelledby` 指向可见标签、`aria-label` 可覆盖；
  组禁用 + disabledMessage 时 `aria-disabled` + `form=""` 保持可聚焦，单项禁用用
  原生 `disabled`；方向键/空格交给原生 radio 组。
- **Vue 映射**：Item 的 `interactiveEl` 只接受元素，而 radio 在父级渲染时尚不存在 →
  传稳定的「活元素句柄」（Proxy，按需解析到挂载后的 input），首渲染/SSR 即委托模式。
- **无 parity fixtures**：官方组件脱离 RadioList context 抛错，harness 无法注入
  React context（见 parity 文档）；由官方 SSR 上下文对比 + 挂载测试覆盖。
- **Indicator**：已接入 `components/Indicator`（官方 `useIndicator('radio')`），本文件不再
  内联指示器 DOM/样式；hover 的 `indicatorScope` 通道在客户端挂载后补标记（见 parity 报告）。
- **禁用行**：委托点击的 `disabled` 早退已补到 Item（官方 `useClickableContainerProxy`
  语义），「活元素句柄」不再需要禁用短路。
- **焦点环**：已接入 `composables/useIndicatorFocusRing.ts`（官方同款：`:focus-visible`
  时把共享焦点环 longhand 内联到指示器自身元素，失焦逐属性清空，禁用跳过）。
- **触摸命中带**：已接入共享 `useHitAreaWatch`（官方 `useTouchHitArea(!isDisabled)`）；
  非禁用行根的 `--hit-area` 修饰类携带 coarse-only `::after` 带，测量 insets 写到行根。
- **仍依赖阻塞**：layer-scoped context 复位的前置条件见
  [docs/parity/RadioListItem.md](../../../../../docs/parity/RadioListItem.md)。
