# NavHeadingMenu 一致性报告

- 官方来源为 `@astryxdesign/core@0.7.17` 的 `src/NavMenu/NavHeadingMenu.tsx`、`NavMenuContext.tsx` 和公开 `dist/NavMenu/index.d.ts`。
- Vue 实现位于 `packages/core/src/components/NavMenu/`。用共享列表焦点、字符搜索、菜单按压与溢出测量接入键盘和触摸交互。
- 独立使用输出 `role="menu"`，标题宿主已经提供命名菜单时输出 `role="none"`。公开上下文与内部宿主、dismiss 上下文分别保留官方职责。菜单尺寸经上下文传给条目，`minWidth` 优先于尺寸默认值。
- TopNav 和折叠 SideNav 提供选择即关闭回调。展开 SideNav 提供菜单外鼠标释放时的关闭回调，选择条目不会触发该回调。
- 当前仅做源码对照。叠压定位、触摸滑选和焦点行为待运行验证。
