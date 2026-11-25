# MobileNav（移动导航抽屉）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/MobileNav/)
> `MobileNav.tsx`（819 行）、`MobileNavToggle.tsx`（121）、`MobileNav.doc.mjs`。
> 一致性报告：[docs/parity/MobileNav.md](../../../../../docs/parity/MobileNav.md)
> （`MobileNavToggle` 同名报告见同目录）。

移动端滑出抽屉 + 汉堡开关。抽屉用原生 `<dialog>` + `showModal()` 顶层渲染：
浏览器提供 `::backdrop`、焦点陷阱与页面隔离；Vue 版同时复用共享 `useScrollLock`。

## 文件

| 文件 | 内容 |
| --- | --- |
| `MobileNav.vue` / `.types.ts` | 抽屉：原生 dialog、header（字符串 → `Heading level=2`，否则节点）、关闭按钮、可滚动 `nav` 内容、宽度/方向/受控开关 |
| `MobileNavToggle.vue` / `.types.ts` | 汉堡按钮：读 `AppShellMobileContext`，断点以上/未启用时渲染 null |
| `mobileNavMotion.ts` | 抽屉开合动画（共享 motion：`animator` 驱动抽屉 `translate` + `::backdrop` 透明度；P1-M4） |
| `renderNode.ts` | 头部 ReactNode 的 Vue 投影（组件目录私有） |
| `*.fixtures.ts` / `*.test.ts` | parity:dom 输入（关闭态 SSR）+ 开关/取消/尺寸用例 |
| `index.ts` | 导出 2 个组件与类型（对齐官方导出集合） |

## DOM 契约（关闭态 SSR，逐字符对齐官方）

```html
<dialog class="astryx-mobile-nav …" data-side="end" data-astryx-layer-root=""
        aria-label="Navigation" id="…">
  <div class="astryx-mobile-nav-drawer …" data-side="end" tabindex="-1"
       style="--astryx-mobile-nav-width:320px">
    <div class="…header">
      <h2 class="astryx-heading …">Navigation</h2>       <!-- 字符串 header -->
      <button class="astryx-button" aria-label="Close navigation">…</button>
    </div>
    <nav class="…content" aria-label="Navigation">…</nav>
  </div>
</dialog>
```

- 根稳定类：`astryx-mobile-nav`（`data-side`）+ 内部 `astryx-mobile-nav__*`；
  抽屉内容 `astryx-mobile-nav-drawer`（`data-side`）。
- 宽度动态值形态镜像官方 StyleX 动态样式：**内联 CSS 变量 + 类规则**
  （`--astryx-mobile-nav-width` + `width: var(...)` + `max-width: 85vw`）。
- `data-astryx-layer-root=""`：官方 `layerClickBoundary` 写在 dialog 根上的私有标记。

## API 映射（要点）

| 官方 | Vue 版 |
| --- | --- |
| `isOpen` + `onOpenChange` | 同名 + `openChange` / `update:open` emit；AppShell 内缺省读 `AppShellMobileContext` |
| `header`（string 或 ReactNode） | 同名 prop + `#header` 插槽 |
| `width` / `side` / `label` / `data-testid` | 同名 |
| `MobileNavToggle.children/label/onClick/data-testid` | 同名 + 默认插槽（自定义图标） |
| `xstyle` / 其余 attrs | attrs 透传 |

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 |
| --- | --- | --- |
| 共享关闭栈（`useLayerDismissal`：Escape 只关栈顶 / IME 保护） | TEMP-PENDING | 原生 `cancel` 事件 + 自身关闭路径承担；打开的抽屉可被自身 Escape 关闭。 |
| 抽屉开合动画 | ✅ **动画已接共享 motion 层**（P1-M4，2026-11-25） | 抽屉滑入/滑出与 `::backdrop` 淡入淡出原先由 CSS transition 播；现由 `mobileNavMotion.ts` 交给共享 `animator`：时长/曲线仍读主题 `--duration-medium` / `--ease-standard`（主题调时长/曲线继续生效），Reduce Motion 走共享判定（细指针立即落位、粗指针 200ms 交叉淡化）。`<dialog>` 的 `showModal()` / `close()` 与焦点恢复时序不变（关闭仍同步 `close()`，退场动画借官方的 `display` allow-discrete 保持窗口播完）。 |
| `presentationHold` / `holdEntranceInput` / 滑动关闭手势 | TEMP-PENDING | 官方关闭延迟到滑出结束（`presentationHold`）并在退场期保持模态；Vue 版保留同步 `close()` 语义，因此遮罩随顶层移除立即消散（抽屉退场动画仍借 display 保持窗口播放）。`holdEntranceInput` 入场期点击吞噬与触摸滑动关闭未移植。 |
| `layerClickBoundary` / `LayerContentBoundary` / `ModalAnnounceProvider` / `LayerDepthProvider` | TEMP-PENDING | 仅保留 `data-astryx-layer-root` 标记；层内上下文复位与读屏播报未移植。 |
| 焦点包含 | 实现方式 | 由浏览器原生 modal dialog 提供（官方 `useFocusRegionContainment` 的包装未移植）；打开时聚焦抽屉容器、关闭后显式把焦点还给 opener。 |
| AppShell 自动抽屉接线 | ✅ 已接线 | AppShell 删除占位 Button：移动 sideNav-only 自动顶栏渲染正式 `MobileNavToggle`；自动抽屉由 AppShell 把 TopNav 以 `TopNavRenderContext='drawer'` 渲染，TopNav 在 drawer 模式下渲染 `<MobileNav>`（打开/关闭/焦点/滚动锁复用本组件）。AppShell 侧测试见 `AppShell.test.ts` / `docs/parity/AppShell.md`。 |
| `MobileNavToggle` 默认图标尺寸 | 实现方式 | 官方 `<Icon icon="menu" color="inherit" />` 的尺寸来自 Button 的 `IconDefaultSizeProvider`（md 按钮 → sm 图标）；Vue 版 `IconDefaultSizeContext` **已移植**（`components/Icon`），但 Button 尚未接线该上下文（Button README TEMP-PENDING），故显式 `size="sm"`，保持与官方 SSR 相同的 `data-size="sm"`。 |
| i18n | 已接入 | `useComponentTranslator()` + `registerEnglishFallback`：MobileNav `@astryx.mobileNav.navigation`（label 缺省、header 非字符串时）与 `@astryx.mobileNav.closeNavigation`；MobileNavToggle `@astryx.mobileNav.toggle.open`（`label` prop 仍优先）。 |

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/MobileNav   # 10 cases
node scripts/parity/parity-dom.mjs MobileNav MobileNavToggle          # 9 fixtures 全绿
node scripts/parity/parity-css.mjs MobileNav
# P1-M4 前基线：keys 14 · ✅ 13 · ⚠️ 1 · ❌ 0
# P1-M4 后：keys 14 · ✅ 10 · ⚠️ 2 · ❌ 2（backdrop / drawer 两个 style key 的
# transition 声明面被移除、opacity 改为消费共享 animator 写的私有变量；
# 预期迁移差异，详见 docs/parity/MobileNav.md「P1-M4 动画迁移」）
```
