# DateRangeInput 一致性报告

按 Astryx 0.7.23 的 DateRangeInput、DateRangeCalendar、DateRangePresetList、DateRangeSheetFrame、RangeMonthList 和 Calendar 复核。Vue 实现位于 `packages/core/src/components/DateRangeInput/`，共享日期选择与键盘规则位于 `Calendar/calendarPicking.ts`。

## 接口与交互

- `presentation` 默认使用 `adaptive-bottom-sheet`。主指针为粗指针时打开底部面板，其他情况打开弹出日历。显式 `popover` 和 `bottom-sheet` 可覆盖默认值。
- 首次聚焦、鼠标或笔进入、按下时预载对应模块。模块就绪之前触发器保持关闭。重复点击只保留一次打开请求，Escape、外部按下、焦点移到字段外、切换界面、禁用或卸载均会取消。加载失败后可重试。
- 弹出日历选择两次或点击预设立即提交。底部面板保留草稿，按 Apply 提交有变化的完整范围。关闭不提交。在选择起点后按 Escape 会清除起点并保留面板。
- 紧凑视口使用面板自身滚动区。标题和星期行固定在顶部，Apply 固定在底部。各月只显示实际周数，每个网格保留可访问的星期列标题。宽视口横向显示两列，单独保留焦点所在月。未设置上下限时，默认可访问打开月份前后各 600 个月。
- 月份、日历系统、起始星期、禁用日期和日期跨度使用共享日历规则。方向键跨月跳过禁用日期，PageUp 和 PageDown 跨月，按住 Shift 时跨年。范围起止日期自动排序。最小跨度大于一天时再次点击起点清除部分选择。
- 除受控 `value` 和 `change` 外，保留 Vue 的 `defaultValue` 和 `v-model:value`。异步 `changeAction` 期间的乐观显示由 Vue 响应式状态管理。

## 验证范围

- 31 个 SSR 夹具覆盖展示方式、RTL 标签、跨年历法、尺寸、状态提示、禁用原因、清除按钮、描述、必填和可选、宽度与月份配置。预设和动态日期约束包含函数，使用交互测试覆盖。
- DateRangeInput 38 个用例与 Calendar 49 个用例通过。虚拟列表测试提供滚动区尺寸并模拟滚动偏移，验证焦点保留、跨月和跨年导航、草稿与 Apply、禁用预设、日期跨度、Escape 和延迟加载取消。
- 实体设备的惯性滚动、拖动面板与滚动切换、字体缩放和屏幕阅读器播报仍需浏览器或真机验证。横向列表按两个等宽列计算可见区，纵向复用共享 `useListWindow`。两者都只挂载可见月份、相邻缓冲区及仍持有焦点的月份。
- 0.7.23 SSR 对照通过 DateRangeInput 31 组及 Calendar 21 组。CSS 声明对照通过 Calendar 39 项，DateRangeInput 36 项中 31 项静态值一致，5 项动态值按 ADR-4 使用 CSS 变量，未发现缺失或多余属性。动态项是 `monthTitleRows`、`verticalSize`、`verticalOffset`、`horizontalSize`、`horizontalSpacer`。分别由实测标题行高、列表总行数、月首行偏移、双列宽度和未挂载月份数量计算，样式表无法在构建时确定这些尺寸。
