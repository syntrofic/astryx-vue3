## 颜色与表面

默认外观来自 Astryx Neutral。浅色画布为 `#f1f1f1`，普通表面为 `#ffffff`，主要操作为 `#1b1b1b`。设置 `data-sy-theme="system"` 跟随设备外观。[设计规范](/docs/design-rules/) · [七套内置主题](/themes/)

## 排版与间距

Neutral 使用 Figtree，正文基准为 14 px，窄屏触摸设备的基准为 16 px。按钮和字段使用 10 px 圆角。常规容器、代码块和弹窗使用 12 px 圆角。组件和布局共用 Astryx 的间距尺度。

## 交互与动效

用上游语义令牌统一按压、进场、退场与布局过渡。Neutral 的快速与中等动效为 125 ms 和 300 ms。浮层、表格和导航保持操作焦点，并响应系统的减少动效偏好。

在 Vue 中可使用 `createAnimator`、`useAnimatedLayout`、`useEntryAnimation` 和手势控制器对接这些令牌。[动效示例](/docs/vue/components/motion/) · [主题设置](/docs/theming/)

## 移植索引

下表逐项链接固定版本的 Astryx 源码及其 Vue、NativeScript-Vue 和 CLI 对应入口。[组件示例](/docs/standard-design/examples/) · [页面模板](/templates/) · [致谢与许可证](/acknowledgements/)
