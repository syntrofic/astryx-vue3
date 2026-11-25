# Drawer 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` `src/Drawer/Drawer.tsx`（687 行）+ `useDrawerDialogPresence.ts`（307）+ `index.ts` + `Drawer.doc.mjs`
- Vue 实现：`packages/core/src/components/Drawer/`（`Drawer.vue` / `DrawerHeader.vue` / `.types.ts` / `.fixtures.ts` / `DrawerHeader.fixtures.ts` / `.test.ts` / `useSettledOpen.ts` / `useBackdropPress.ts` / `index.ts` / `README.md`）
- 历史 DOM、样式及行为结果见下文。最新的原生宿主退出和合成 `close` 待浏览器复验。
- 覆盖：fixtures 11 条（Drawer）：default / closed / side=start / hasScrim=false / purpose(form·required) / width 字符串 / experimental.isFullWidthOnMobile / padding(0·2) / className

## 自动化结果（2026-11-24）

- `node scripts/parity/parity-dom.mjs Drawer DrawerHeader`：**fixtures ✅ 19 / ❌ 0（Drawer 11 + DrawerHeader 8），组件 2/2**
- `node scripts/parity/parity-css.mjs Drawer`：**keys 19 · ✅ 18 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
  - ⚠️ `inlineSize`：官方 spec 抽取把动态 `width`（desktopWidth/mobileWidth 两个表达式）序列化成
    `"[object Object]"`；Vue 版按 ADR-4 用 `var(--astryx-drawer-width)` +
    `@media (max-width: 640px) { width: var(--astryx-drawer-mobile-width) }`，L2 的内联变量数量/值一致。
- `node_modules/.bin/vitest run packages/core/src/components/Drawer`：**20/20 ✅**（Drawer 12 + DrawerHeader 8）
- `node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json`：本组件文件无错误

## a11y / 焦点行为对照

| 官方行为 | Vue 版 | 结果 |
| --- | --- | --- |
| `showModal()`（hasScrim）/ `showPopover('manual')`（非模态）/ 旧浏览器回退 `show()` | 同左 + 无原生 API（jsdom）时回退 `open` 属性 | ✅ |
| `aria-label=label`（required）；非模态 `popover="manual"`；required+modal → role=alertdialog | 同左 | ✅ |
| `aria-modal` 只在水合后的 modal 上写 | 同左 | ✅ |
| 内容区 `<div tabindex="-1">`（对话框的聚焦步骤落在面板本身） | 同左 | ✅ |
| 宿主呈现后聚焦 `data-autofocus`，关闭后归还焦点 | 记录宿主所属文档中的开启控件，卸载时使用共享焦点修复 | 源码已接入 |
| Escape 交给共享关闭栈；`required` 吞键；`cancel` preventDefault 后按栈规则应答 | 复用 Layer `useLayerDismissal` | ✅ |
| 遮罩按下、抬起都在 dialog 外壳时关闭 `purpose=info` 的模态 Drawer | 共享 `useBackdropPress`，检查同一按压关闭的上层 popover | 源码已接入 |
| 模态时锁页面滚动；非模态不锁 | 复用 `useScrollLock` | ✅ |
| 面板滑入/滑出 transform 过渡；reduce-motion 0.01s；页面加载即打开不播 | CSS 逐条翻译 + `--settled` 类 | ✅ |
| 退出后离开原生宿主并在同一任务隐藏 | 读取 transform 的过渡时长和延迟作为备用计时，同步移除面板显示类 | 待浏览器复验 |
| 非模态退出时归还焦点，再派发一次 `close` | 使用宿主所属文档的事件构造器，卸载时也派发 | 待浏览器复验 |
| `side` 在退出期间锁定（官方 exitSide） | 同左（`exitSide` shallowRef） | ✅ |
| 移动端（<640px）保留 56px 页面露出 / experimental 全宽 | 同左（CSS 变量 + media query） | ✅ |
| 焦点陷阱（useFocusTrap） | 复用 `useFocusRegionContainment` | 待跨文档验收 |

## 浏览器待复验

- 验证退出后的首帧、过渡中重开、模态切换和非模态 `close` 的焦点顺序。
- 验证 iframe 或嵌套弹层内的焦点包含、打开触发器移除后的回退，以及 toast 与模态播报落点。
- 验证触摸入场输入持有及覆盖弹层的遮罩按压顺序。
