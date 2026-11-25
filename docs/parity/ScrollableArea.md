# ScrollableArea 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17`
  - `packages/core/src/ScrollableArea/ScrollableArea.tsx`（263 行）
  - `packages/core/src/hooks/useScrollableArea.ts`（793 行，行为核心）
  - `packages/core/src/hooks/scrollGeometry.ts`（222 行）
  - `ScrollableArea.doc.mjs`、`index.ts`
  - 依赖的共享样式：`hooks/scrollEdgeFade.ts`、`hooks/scrollbarGutter.ts` 等 **未使用**（见 §「未覆盖」）
- Vue 实现：`packages/core/src/components/ScrollableArea/`
  （`ScrollableArea.vue` / `ScrollableArea.types.ts` / `scrollable-area.css` /
  `ScrollableArea.fixtures.ts` / `ScrollableArea.test.ts` / `index.ts` / `README.md`）
- 共享 composables（Table 共用，组件内**无本地副本**）：
  `packages/core/src/composables/useScrollableArea.ts`（官方 793 行）、
  `composables/scrollGeometry.ts`（222 行，逐行移植）、
  `composables/scrollGeometrySubscriptions.ts`、`composables/scrollOwnerRegistry.ts`
- **结论：DOM ✅ / 样式 ✅（1 条 ⚠️ 已解释：ADR-4 动态 sizing）/ 行为 ✅（共享 composable 全量移植，剩余缺口见 §「未覆盖」）**
- 覆盖：fixtures **23** 条；`axis` 3 值；`role` 2 值；`overscroll` 2 值；`stickyContainment`
  2 值（含 always × 三轴）；`padding` 缺省/0/2/6；`paddingInline`/`paddingBlock`/逐边/组合；
  sizing 数字/字符串；`isFullBleed`；attrs/class/style；调用方 `overflow` 被接管；组合。
  组件单测 **14** 例（SSR 结构 + 枚举 + 内容盒 + 动态变量 + 客户端测量/滚动端部）。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs ScrollableArea
#   ScrollableArea（23 fixtures）✅ 23 / ❌ 0

node scripts/parity/parity-css.mjs ScrollableArea
#   keys 5 · ✅ 4 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/ScrollableArea/ScrollableArea.test.ts
#   14 passed
node_modules/.bin/vitest run packages/core/src/components/Table packages/core/src/components/ScrollableArea
#   71 passed（Table 57 + ScrollableArea 14；共享 composable 回归）
```

## DOM 契约逐项核对（官方 SSR 实测 vs Vue SSR）

| 分支 | 官方 SSR | Vue SSR | 结果 |
| --- | --- | --- | --- |
| viewport | `class="astryx-scrollable-area"` + `data-axis` + `role` + `aria-label` | 同 | ✅ |
| 初始状态 | `data-scroll-axis="block"` + 四条 `data-scroll-*-start/end="true"`；无 `tabindex`、无 `data-scrollable-*` | 同 | ✅ |
| overflow | `style="--x-overflowX:clip;--x-overflowY:clip;overscroll-behavior-y:auto"` | 共享 `--astryx-scroll-overflow-x/y` + 同 overscroll（自定义属性名被 L2 归一化） | ✅ |
| `axis` 3 值 | `data-axis`；overscroll 只出现在请求轴 | 同 | ✅ |
| `stickyContainment="always"` | 首帧 `overflow-x:hidden/auto` 按请求轴 | 同 | ✅ |
| sizing | `--x-width:300px;--x-height:50vh;…`（数字 → px） | `--astryx-scrollable-area-*` | ✅ |
| 内容盒 | `<div … data-scroll-content="">` | `data-scroll-content`（Vue SSR 裸属性；jsdom 归一化等价） | ✅ |
| 调用方 `style` 的 overflow | 被 `withoutOwnedOverflow` 丢弃，其余保留 | 同 | ✅ |
| `isFullBleed` | 加原子类（无 data） | 内部类 | ✅ |
| 内容 padding | 共享 Layout padding 类（无 inline style / data） | 同（import 共享 `Layout` 类） | ✅ |
| `className`/`style`/`id` | viewport 承载 | 同 | ✅ |

## 样式声明（parity:css，5 个 style key）

| style key | 声明数 | 结果 |
| --- | --- | --- |
| `viewport`（box-sizing / max-inline-size / max-block-size / scrollbar-color + 2 个媒体分支 / container-type @supports） | 6 | ✅ |
| `fullBleed`（margin-inline-start/end、max-inline-size、margin-block-start/end 条件） | 5 | ✅（`calc()` 值逐字符一致） |
| `content`（box-sizing / min-inline-size / min-block-size） | 3 | ✅ |
| `contentWithInlineOverflow`（inline-size: max-content） | 1 | ✅ |
| `sizing`（dynamic：width/height/maxWidth/minHeight） | 4 | ⚠️ ADR-4 变量间接 |

### ⚠️ 明细：`dynamicStyles.sizing`

官方把 viewport 尺寸编译为「类声明 + 内联变量」；Vue 版按 ADR-4 用可读变量
`--astryx-scrollable-area-*` + 类规则，逐属性条件化。parity:css 判 ⚠️（已批准模式）。

## 共享 composable（已从局部实现迁移）

`useScrollableArea` / `scrollGeometry` 已迁移到 `packages/core/src/composables/`，
Table 的滚动区域与窗口化复用同一实现（原先两处本地副本已删除，缺口已收口）：

| composable 文件 | 官方来源 | 状态 |
| --- | --- | --- |
| `composables/scrollGeometry.ts` | `hooks/scrollGeometry.ts`（222 行） | ✅ 逐行移植 |
| `composables/useScrollableArea.ts` | `hooks/useScrollableArea.ts`（793 行） | ✅ 全量行为移植（Vue 返回 ref + props getter） |
| `composables/scrollGeometrySubscriptions.ts` | `hooks/scrollGeometrySubscriptions.ts`（49 行） | ✅ 逐行移植（`sharedRealm` → 模块级 WeakMap） |
| `composables/scrollOwnerRegistry.ts` | `hooks/scrollOwnerRegistry.ts`（54 行） | ✅ 逐行移植（`sharedRealm` → 模块级 WeakMap） |

- **API**：`useScrollableArea({axis, keyboardAccess, overscroll?, stickyContainment?})`，
  `axis`/`keyboardAccess` 等接受 `MaybeRefOrGetter`；返回
  `{viewportRef, contentRef, state, getViewportProps, getContentProps}`。
  `getViewportProps(props?)` 合并调用方属性并产出行为属性（role/aria-label/tabindex/
  `--astryx-scroll-overflow-x/y`/overscroll-behavior/`data-scroll-*`）；
  `getContentProps(props?)` 产出 `data-scroll-content=""` + 调用方属性。
- **SSR 安全**：模块顶层无 DOM；测量与全部监听在挂载后的 post-flush 建立。
- **失效来源**：ResizeObserver（viewport/content）、scroll（passive 快速路径）、
  window/visualViewport resize、content load、transition/animation、`document.fonts`、
  viewport/content 及祖先的 class/dir/hidden/style mutation；每次测量/滚动后
  `publishScrollGeometry`（content/layout 两级），供 Table 窗口化订阅。
- `contentOrViewport` 使用具名滚动视口参与原生 Tab。向前首次进入时，符合条件的普通链接或按钮接手；Shift+Tab 临时跳过被委托的视口停靠点。Tab 的按键意图、角色、正 tabindex、隐藏和嵌套滚动边界按官方判断。BottomSheet 已通过共享 hook 消费；`scrollEdgeFade` 仍由调用方发布。

仍待替换的声明（非 composable 归属）：

| 位置 | 官方共享来源 | 待迁移到 |
| --- | --- | --- |
| `scrollable-area.css`：focus ring | `utils/focusOutline.stylex.ts` | `packages/core/src/styles/`（共享 focus ring） |
| `scrollable-area.css`：block 出血发布 | `Layout/containerBlockBleed.stylex.ts` | 共享 Layout 模块（w1-layout-a） |

共享 composable 的 **barrel 导出**（`packages/core/src/composables/index.ts`）属 Lead
维护的共享文件，本任务未改动；`ScrollableArea/index.ts` 已导出其公共类型。

## 关于需求描述的「滚动边缘渐隐（scrollEdgeFade）/ scrollbar gutter」

**官方 `ScrollableArea` 不使用这两个 hook**（源码 grep 证据）：

- `hooks/scrollEdgeFade.ts` 的消费者：`CodeBlock.tsx`、`Tokenizer.tsx`、
  `Table/plugins/stickyColumns/useTableStickyColumns.tsx`、`Table/Table.tsx`；
- `hooks/scrollbarGutter.ts` 的消费者：`hooks/useScrollLock.ts`、`hooks/rootScrollStyles.ts`
  （即 `useScrollLock` / `MobileNav` 系）。

因此本组件未实现它们；它们属于后续批次组件（Table / Tokenizer / CodeBlock / Modal 系）的
依赖，若现在移植会是无消费者的死代码。已在 README §7 说明。

## 已登记偏差

1. **动态样式变量名**：官方 `--x-overflowX` / `--x-width` 等 → 可读
   `--astryx-scrollable-area-*`（ADR-1/4）。覆写入口仍是 `overflow` / `width` 等类规则声明。
2. **独立 CSS 文件 `scrollable-area.css`**：hook 的 overflow、共享 focus ring、Layout 出血
   发布都不在 `ScrollableArea.tsx` 自身 stylex 内，放进 `.vue` 会被 parity:css 判为
   「多余属性」❌。改按独立 CSS（与 `Layout/layout.css` 同一做法）提供，由 `index.ts` 引入；
   这些声明不参与声明级比对，本行作为工具盲区显式登记。
3. **共享 composable 语义差异**：
   - 返回 Vue 模板 `ref` + `getViewportProps/getContentProps`（官方为 React callback ref），
     `state` 语义一致；`axis` 接受 `MaybeRefOrGetter`，变化时重新布线（等价官方 effect 依赖）；
   - `contentOrViewport` 的原生键盘路径已接入。已有 `viewport`（本组件）和 `content`（Table）维持原有焦点归属；
   - `sharedRealm` → 模块级 WeakMap/单例（同页多份 Core 副本不共享滚动所有者表）。
4. **`xstyle`**：官方 StyleXStyles（条件键）→ 普通 CSS 对象/数组（ADR-5）。
5. **内容 padding 的容器变量**：实际 padding 复用共享 `Layout` 的 padding 类（family 顺序
   已保证覆盖优先）；`--container-padding-*` 变量族在「基础 step 大于覆盖 step」时可能取到
   基础值（共享 `layout.css` 按 step 排列规则所致），只影响嵌套全出血子组件的补偿量，
   不影响本组件自身 padding。待共享 Layout container 模块统一后修复。

## 未覆盖 / 后续

- **L5 视觉**：真实浏览器里的原生滚动条（`scrollbar-color` 媒体分支）、`isFullBleed` 逃逸、
  内容盒 100% 最小尺寸与 inline 轴 max-content 的实际布局。
- **L4 主题层**：`astryx-scrollable-area[data-axis]` 主题覆盖需主题快照验证。
- 客户端测量在 jsdom 下用 stub 几何验证（可滚动 → `tabindex=0` / `data-scrollable-*`，
  滚到底部 → `data-scroll-block-*` 更新）；真实 ResizeObserver/MutationObserver 行为需浏览器。
- 共享 composable 的包级 barrel 导出（`composables/index.ts`）由 Lead 维护；本任务已从
  `ScrollableArea/index.ts` 公开类型，组件可直接从 `composables/useScrollableArea` 导入。
- 真实浏览器下的 mutation/ancestor-style 重测、`document.fonts` 异步重测需浏览器验证
  （jsdom 仅验证 ResizeObserver/scroll/focus 路径与 stub 几何）。
