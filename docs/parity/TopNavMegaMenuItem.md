# TopNavMegaMenuItem 一致性报告

- 官方来源：`packages/core/src/TopNav/TopNavMegaMenuItem.tsx`（313 行）+ 同名 `doc.mjs`
- Vue 实现：`packages/core/src/components/TopNav/TopNavMegaMenuItem.vue`
- 历史 DOM、样式与行为结果已记录。共享输入规则与 AppShell 联动待浏览器复验。
- 覆盖：fixtures 4 条（default / href / description / description-no-href）；
  单测 3 例（链接行 / 无 href 无 onClick 的 `div` 行 / 描述行）。
- 已对齐：桌面行（`<a href>` / `<button type=button>` / `<div>` 三态）、
  `themeProps('top-nav-mega-menu-item')`、icon 40×40 区、title/description 两行结构、
  `hasCloseOnSelect` + `pickCloses` 关闭面板、抽屉模式（`data-mode="drawer"`）行外观
  （`astryx-top-nav__nav-item` + 32×32 icon + title/description）、`tabIndex` 透传。

菜单选中读取所属文档的共享输入状态，键盘、触摸和触控笔选中后关闭。Mega Menu 项通过共享按压控制器绘制反馈，链接组件可以动态替换。抽屉选择复用 AppShell 的关闭规则，已阻止默认导航的链接仍按普通选择关闭。

待浏览器复验混合输入设备、跨文档菜单和自定义链接组件不传事件的情形。
