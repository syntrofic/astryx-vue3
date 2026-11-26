# Resizable 一致性报告

- 官方来源：`packages/core/src/Resizable/`（`Resizable.doc.mjs` 356 + `ResizeHandle.tsx` 784 +
  `createResizable.ts` 1616 + `index.ts` 23 + `resizableModel.ts` 464 +
  `resizablePane.ts` 610 + `resizeGesture.ts` 397 + `separatorAttributes.ts` 72 +
  `useResizable.doc.mjs` 221 + `useResizable.ts` 653 + `utils.ts` 35 = 4,654 行）
- Vue 实现：`packages/core/src/components/Resizable/`（内部模块；无独立 `.vue`）
- 结论：DOM ✅（`ResizeHandle` 结构/ARIA 由 SSR 单测逐项断言）/
  样式 ✅（`resizable.css` 逐条转写 `ResizeHandle.tsx` 的 `stylex.create`，
  含 `:is([dir="rtl"] *)` 分支与 tokens）/ 行为 ⚠️（状态机/键盘/ARIA/持久化
  等价；动效已接共享引擎，浏览器边缘行为待核验）
- 覆盖：fixtures 10 条（`Resizable.fixtures.ts`，单测夹具，props 可 JSON 序列化）;
  `Resizable.test.ts` 23 用例；`LayoutPanel` 契约覆盖
- 已登记偏差：见下
- 未覆盖/后续：见下

## 公开面

官方 `Resizable/index.ts`：`percent`、`useResizable`、`ResizeHandle` + 9 个类型。
Vue `index.ts` 逐条对齐；另暴露 `@internal` 接缝（`isResizableRegion` /
`resizablePropsOf` / `endResizeAt` / `getCollapseControls` /
`getEffectiveMaxPx` / `separatorAttributes` / `KEYBOARD_STEP` /
`KEYBOARD_LARGE_STEP` / model 纯函数），供 `LayoutPanel` 接线与单测。

`LayoutPanel.resizable` 契约（官方 `LayoutPanel.tsx` L245-L311 / L398-L430）：

| 官方 | Vue |
| --- | --- |
| `effectiveWidth = resizable._size`（忽略 `width`） | 同（`resizablePropsOf` + getter） |
| `isZeroWidth` 驱动 `zeroWidth` 样式与滚动/间距分支 | 同 |
| 折叠时先 `noteFocusBeforeCollapse` 移焦点，下一提交 `inert`+`aria-hidden` | 提交前记录面板内的焦点，提交后移到手柄并置 `inert` 和 `aria-hidden` |
| `paneLink` / `pane` 通道（`resizablePane.ts`） | Vue 用区域与相邻手柄注册衔接面板及布局动画 |

## ResizeHandle DOM（SSR 已比对）

官方 `ResizeHandle.tsx` 渲染：根 `themeProps('resize-handle')` + `role=separator`
+ separator ARIA + `data-resizing` + 抓取区 + pill（或自定义插槽）。
Vue 版同结构，条件类用内部修饰类表达（`__hit-area` / `__pill` + `--*`）：

| 官方 stylex 键 | Vue 类 |
| --- | --- |
| `styles.handle` | `.astryx-resize-handle`（基础声明） |
| `styles.overlay*` | `.astryx-resize-handle--overlay*` |
| `styles.horizontal/vertical` | `.astryx-resize-handle--horizontal/--vertical` |
| `styles.noDivider*` | `.astryx-resize-handle--no-divider-*` |
| `styles.handleHover/handleActive` | `.astryx-resize-handle--hover/--active` |
| `styles.disabled` | `.astryx-resize-handle--disabled` |
| `styles.hitArea*` / `dynamicStyles.hitAreaLength*` | `.astryx-resize-handle__hit-area--*` + 内联变量 `--astryx-resize-handle-pane-length`（ADR-4「类 + 变量」形态） |
| `styles.pill*` / `dynamicStyles.pillOffset*` | `.astryx-resize-handle__pill--*`（含 RTL 镜像分支与桥接伪元素） |

ARIA 推导复用官方 `separatorAttributes` 的逐行移植（`Resizable.model.ts`）：
orientation 取反轴、`aria-valuenow` 夹在 min/max 内、折叠时 `aria-valuenow=min`
且 `aria-valuetext="Collapsed"`、禁用保留 tab 停点、无配置最大值时用容器/视口
测量范围替身（`standInMaximum` + `registerEffectiveMaxPx`）。

## 已登记偏差

1. **面板与手柄动效**
   - LayoutPanel 连接区域和相邻 ResizeHandle。展开、收起和相邻布局位置使用共享边缘展开与 glide。边界外拖动由手柄绘制 rubber band，并由共享 settle spring 收回。
   - 拖住正在收起的面板时，使用相邻手柄的实际中点估算可见宽度，识别 RTL 与面板内容侧。找不到正在滑动的相邻手柄时从面板动画采样。拖动接管面板边缘和相邻元素本次新增的平移，不暂停已有或非平移的动画。
   - 指针释放导致收起时，手柄保留超限偏移直至布局测量，并从实际显示位置进入收起动画。受控面板保持打开时，下一帧用共享 settle spring 弹回。后续拖动可从弹回中的手柄位置接续。动画反转及布局边缘行为尚待浏览器核验。
2. **像素尺寸**由 Table 和 Resizable 的公开子路径共同导出同一服务端构造函数。
3. **手柄文案**接入生成的语言目录和共享翻译器。
4. **controlled `isCollapsed` 的响应式更新**：Vue 配置在 `watchEffect` 中读取，
   传 `reactive` / 组件 `props` / `Ref` 对象可随渲染更新；传普通值对象按
   setup 快照处理（官方每次渲染传新对象）。
5. **SFC 形态**：目录内无 `.vue`（`ResizeHandle` 为渲染函数 + `resizable.css`）。
   官方没有 `Resizable` 组件，若以目录名生成 `Resizable.vue` 会产生官方不存在的
   组件名；因此保持内部模块形态。L2/L3 工具按 `*.vue` 发现组件，本模块
   **不适用**（不是失败），parity 替代口径见下。

## parity 口径

- `parity:dom` / `parity:css`：本目录无 `.vue`，工具跳过（不计 ❌）。声明面
  对照基准为 `docs/specs/css/Resizable.json`（官方抽取），`resizable.css`
  逐条转写；行为由 `Resizable.test.ts`（23 用例）覆盖，包括 `ResizeHandle`
  的 SSR 结构/ARIA 与 `LayoutPanel` 契约。
- 若未来 Lead 决定为 ResizeHandle 增加 SFC 以纳入 L2：需要可 JSON 序列化的
  fixtures（不含 `resizable` 回调），目录同时满足 `audit-contract` 的
  `Resizable.vue` 约定；当前不做（会新增官方不存在的 `Resizable` 组件命名）。

## 未覆盖 / 后续

- 动画中途接管需要浏览器的 WAAPI 能力。
- `createResizable(handle, options)` 命令式工厂：官方未从 `index.ts` 导出，
  内部件；Vue 版未移植（`useResizable` 已覆盖公开用法）。
- `shrinkOrder` 级联：官方 0.7.17 声明但 Core 未消费（grep 仅 doc + 类型），
  Vue 版同样仅接受。
- L5 视觉：Playwright 截图未覆盖交互态拖拽（`w11-l5-interactive` 推进中）。

## 验收

- `vitest run Resizable` ✅ 23 用例
- `parity:dom` / `parity:css`：本模块无 SFC，不新增条目；`Item` / `List` 见
  对应 parity 文档（0 ❌ 目标）。
- `audit:contract`：目录记为「共享模块」，0 阻塞项。

## API 签名审计（2026-11-26 交接复跑）逐符号证据

- **`ResizeHandle`（`.` 与 `./Resizable` 两个导出位）**：审计列为 `unresolved`（待展开本地）。
  结论：**解析器限制**。本组件是 `.ts` 内的 `defineComponent`（非 `.vue` SFC，
  见上方「SFC 形态」登记），审计的 Vue 组件适配器未登记此形态。逐项核对
  `src/Resizable/ResizeHandle.tsx`（784 行）：props 面（direction/position/isReversed/
  isDisabled/hasDivider/isAlwaysVisible/pillPlacement/label/resizable/children/xstyle）
  与默认值一致；DOM（role=separator、separator ARIA、抓取区+pill/自定义插槽）、
  键盘（方向键 ±10/±50、snaps 邻点、Home/End、Enter 折叠切换）、双击、
  pointer capture 拖拽、body 光标、RTL 乘数均已对齐；`ref` → 模板 ref/`el`（ADR-5）。
- **`useResizable`（`.` 与 `./Resizable`，审计列 `differences`）**：
  - **已修复的真实类型差异**：`SingleResizableArgument`/`MultiResizableArgument`/
    `RejectRemovedPixelBounds` 现在逐字镜像官方条件类型结构
    （`Config extends unknown ?` 分发 + `'regions' extends keyof Config` 判别），
    修复前丢失了联合分发语义（`useResizable.ts`）。
  - **登记的 Vue 适配（保留，非缺陷）**：① `containerRef` 类型为
    `ContainerRefLike = {readonly current: HTMLElement|null} | Ref<HTMLElement|null>`，
    运行时 `readContainer` 同时接受 `.current` 与 `.value`（官方仅 React `RefObject`）；
    ② 返回的 `size`/`isCollapsed` 标 `readonly`——Vue 版是 getter 支撑的响应式属性，
    赋值在严格模式抛 TypeError，readonly 如实反映运行时（官方 React 快照对象可赋值但无意义；
    不削弱消费者可读用法）。
  - 运行时核对：受控 `isCollapsed`、collapse/expand/resize 报告、持久化、
    手势 start/move/end/cancel 语义逐行对齐 `createResizable.ts` 的等价物；
    面板动效差异已在上文「已登记偏差」登记。
