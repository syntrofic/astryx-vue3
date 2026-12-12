# Astryx Vue 3 v0.7.19 兼容性复核

本版适用于 Vue 3.5。已有 Vue 项目可保留 `@syntrofic/*` 导入路径，用 [GitHub 构建归档](15-github-release.md) 替换旧依赖。静态示例自带 Vue、组件、样式与字体。React 应用需要迁移 JSX、Hooks、ref、插槽事件和 StyleX。版本号独立于上游。

## 对照范围

- 以 [Astryx v0.7.17](https://github.com/meta/astryx/tree/v0.7.17) 为行为基准。对比 Core、Lab、Charts、Rich Text、Vega 的入口、导出种类和签名。七套主题沿用该基准，补入新版控件边框变量和拖拽图标。
- 另对 [v0.7.23 Core](https://github.com/meta/astryx/tree/v0.7.23/packages/core) 扫描入口。升级到 Core 的 CommentPin、SelectableCardGroup、TransferList 家族保留原 Lab 别名。新版交互包括日期范围底部面板、TabList 的 edge、重排手柄、时间戳链接、聊天发送图标和移动导航的 xstyle。
- [参考入口选择](../scripts/parity/reference-component-entrypoints.mjs) 列出独立按 0.7.23 渲染的组件，包括内嵌 ChatSendButton 的 ChatComposer。其余组件沿用原基准。视觉复核覆盖的主题为 neutral light。

## API 结果

按「包、入口、符号」计数，同一符号可能出现在根入口及子路径。导出检查核对名字和类型或值的种类。签名检查单独比对参数、返回值和组件属性，并记录 Vue 适配。

| 对照 | 入口 | 导出记录 | 缺失 | 签名差异 | 未解析签名 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0.7.17 五个模块 | 180 | 4,048 | 0 | 68 | 0 |
| 0.7.23 Core | 181 | 3,591 | 22 个 internal 导出 | 47 | 18 个 internal 签名 |

新版 453 项字面量类型匹配。47 条签名差异中 39 条在公开入口，8 条在 internal。旧版五处字面量差异来自新版图标和颜色令牌。下方清单保留严格检查结果。兼容旧 Lab 写法的额外属性也会产生差异，例如 `selectionMode`、`noResultsText` 和 `avatarSrc`。使用 PowerSearch、表格筛选、动画和主题扩展前应检查参数及返回类型。

## 已知边界

- DateRangeInput 可选底部面板，支持预载、取消、预设、草稿和确认。面板使用双月 Calendar，缺少 0.7.23 的虚拟月份滚动与固定星期标题。默认沿用同步弹出层。
- 普通 List 省略 `handle` 时保留 0.7.17 图形。传 `handle: {}` 或使用 TransferList 启用新版拖拽手柄。
- React 的 DOM ref 对应 Vue 模板引用。SelectorOption 和 TransferListSelector 暴露 `el`。自定义 JSX 渲染函数、React Hook 与 StyleX 编译配置仍需改写。
- 完整的屏幕阅读器体验、触摸设备上的系统键盘与手势需按[真机清单](14-manual-device-checklist.md)另测。自动跳过的场景不计入通过数。

## 发布校验

[发布工作流](../.github/workflows/github-release.yml) 检查类型、生成文件、单元测试、CLI、主题、CSS 声明、SSR DOM、静态及交互态截图、跨引擎交互。发布前还从归档新建项目验证导入、源码复制、类型、Vite、SSR、离线 Chromium 交互与校验和。查看[各次执行](https://github.com/syntrofic/astryx-vue3/actions/workflows/github-release.yml)的日志与浏览器报告可区分失败和不适用的场景。

本轮另抽查 Chromium 无障碍树，16 组场景、每侧 353 个归一化节点均一致。Carousel 滚动方向和 Lightbox 排序通过定向 RTL 验证。这些抽查与全站 axe 扫描分开统计。

## 复现

在仓库根目录运行。两个严格检查会因下方列出的差异返回非零退出码，完整细节保留在 JSON。入口报告较大，建议写在忽略的目录中。

```sh
pnpm install --frozen-lockfile
pnpm setup:reference
pnpm exec playwright install chromium webkit firefox
mkdir -p .tools/review
git clone --depth 1 --branch v0.7.17 https://github.com/meta/astryx.git .tools/upstream
node scripts/audit-api-parity.mjs --entries .tools/upstream --literals --records --signatures --strict-signatures > .tools/review/baseline-release.json
node scripts/audit-api-parity.mjs --core-next --literals --records --signatures --strict-signatures > .tools/review/next-release.json
pnpm release:github
pnpm release:verify --browser
pnpm check
PARITY_VISUAL_OUTPUT_DIR=.tools/review/visual pnpm parity:visual
PARITY_VISUAL_OUTPUT_DIR=.tools/review/states pnpm parity:visual:states
pnpm test:browser --output .tools/review/matrix
node scripts/parity/a11y-tree-compare.mjs --output .tools/review/trees
```

## 严格检查差异清单

下表按符号合并多处入口，保留各入口的路径。标记 `.` 表示模块根入口。

### 0.7.23 Core

| 模块 | 结果 | 入口 | 涉及符号 |
| --- | --- | --- | --- |
| core | 导出缺失 | `./internal/reorder` | `isReorderHandle` |
| core | 导出缺失 | `./internal/reorderHandle.stylex` | `reorderHandle` |
| core | 导出缺失 | `./internal/touch` | `ReducedMotionCrossFade`、`playReducedMotionCrossFade`、`useFocusAcrossSwap` |
| core | 导出缺失 | `./internal/module-loader` | `ModuleLoader`、`createModuleLoader` |
| core | 导出缺失 | `./internal/tour` | `containsAlongFlatTree`、`deepActiveElement`、`focusRegionAround`、`getActiveModalOutlet`、`getFocusableElements`、`isHTMLElement`、`isModalDialog`、`isShownAsPopover`、`layerClickBoundary`、`matchesMediaQuery`、`precedes`、`readsPopoverSource`、`takesFocusAsIs`、`useIsomorphicLayoutEffect`、`usePopoverInternal` |
| core | 对象类型 | `.`、`./CommentPin` | `CommentUser` |
| core | 调用签名 | `.` | `createAnimator` |
| core | 调用签名 | `.`、`./CommentPin` | `CommentPin` |
| core | 调用签名 | `.`、`./Collapsible` | `useCollapsible` |
| core | 调用签名 | `.`、`./SelectableCard` | `SelectableCard` |
| core | 调用签名 | `.`、`./SelectableCardGroup` | `SelectableCardGroup` |
| core | 调用签名 | `.`、`./Icon` | `getIconRegistry` |
| core | 调用签名 | `.`、`./Table` | `toSearchFilters`、`useTableFiltering` |
| core | 调用签名 | `.`、`./PowerSearch` | `PowerSearch`、`PowerSearchFilterEditor`、`PowerSearchToken`、`createPowerSearchConfig`、`resolveOperatorLabel`、`usePowerSearchConfig` |
| core | 调用签名 | `.`、`./TransferList` | `TransferList`、`TransferListSelector` |
| core | 调用签名 | `.`、`./Layer`、`./Popover` | `usePopover` |
| core | 调用签名 | `.`、`./hooks` | `useAnimator` |
| core | 调用签名 | `.`、`./theme` | `Theme` |
| core | 调用签名 | `./PowerSearch/utils` | `formatFilterValue` |
| core | 调用签名 | `./internal/reorder` | `ListReorderScope`、`useListReorderScope` |
| core | 调用签名 | `./internal/touch` | `animatorFor`、`createMotionEngine`、`mapProgress`、`prepareFocusReturnOnRemoval` |
| core | 调用签名 | `./internal/line-clamp` | `TruncationTooltip`、`useTruncationTooltipInterest` |
| core | 未解析 | `./internal/reorder` | `isReorderHandle` |
| core | 未解析 | `./internal/touch` | `playReducedMotionCrossFade`、`useFocusAcrossSwap` |
| core | 未解析 | `./internal/module-loader` | `createModuleLoader` |
| core | 未解析 | `./internal/tour` | `containsAlongFlatTree`、`deepActiveElement`、`focusRegionAround`、`getActiveModalOutlet`、`getFocusableElements`、`isHTMLElement`、`isModalDialog`、`isShownAsPopover`、`layerClickBoundary`、`matchesMediaQuery`、`precedes`、`readsPopoverSource`、`takesFocusAsIs`、`usePopoverInternal` |

### 0.7.17 五个模块

| 模块 | 结果 | 入口 | 涉及符号 |
| --- | --- | --- | --- |
| core | 字面量 | `.`、`./Icon` | `IconName` |
| core | 字面量 | `.`、`./theme`、`./theme/tokens.stylex` | `ColorVarName` |
| core | 对象类型 | `.`、`./Icon` | `ComponentIconSlotMap` |
| core | 调用签名 | `.` | `createReorderable` |
| core | 调用签名 | `.`、`./Avatar` | `Avatar`、`resolveSize` |
| core | 调用签名 | `.`、`./AvatarGroup` | `AvatarGroup`、`useAvatarGroup` |
| core | 调用签名 | `.`、`./Carousel` | `Carousel` |
| core | 调用签名 | `.`、`./DateRangeInput` | `DateRangeInput` |
| core | 调用签名 | `.`、`./SelectableCard` | `SelectableCard` |
| core | 调用签名 | `.`、`./Icon` | `Icon`、`getExtendedIcon`、`getIcon`、`getIconRegistry`、`registerIcons`、`useIcon` |
| core | 调用签名 | `.`、`./TabList` | `TabList` |
| core | 调用签名 | `.`、`./Timestamp` | `Timestamp` |
| core | 调用签名 | `.`、`./theme` | `Theme`、`defineTheme`、`generateAdaptationCSS`、`generateOnMediaCSS`、`generateThemeCSS`、`generateThemeRulesSplit`、`getRegisteredTheme`、`getRegisteredThemes`、`isDefinedTheme`、`registerTheme` |
| core | 调用签名 | `.`、`./theme`、`./theme/tokens` | `resolveThemeToken`、`resolveThemeTokens`、`tokenVar` |
| core | 调用签名 | `./internal/reorder` | `adaptReorderable`、`reorderableOptions` |
| lab | 对象类型 | `.` | `CommentPinParticipant` |
| lab | 调用签名 | `.` | `CommentPin`、`SelectableCardGroup`、`TransferList`、`TransferListSelector`、`getChartColors` |
| charts | 调用签名 | `.` | `getChartColors` |
