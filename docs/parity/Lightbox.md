# Lightbox 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` `src/Lightbox/Lightbox.tsx`（2713 行）+ `useLightbox.tsx`（157）+
  `useZoomCore.ts`（478）+ `useZoomStage.ts`（752）+ `zoomStage.ts`（472）+ `index.ts` +
  `Lightbox.doc.mjs` / `useLightbox.doc.mjs`
- Vue 实现：`packages/core/src/components/Lightbox/`（`Lightbox.vue` / `Lightbox.types.ts` /
  `LightboxControl.vue` / `LightboxCaptionNode.ts` / `useLightbox.ts` / `zoomStage.ts` /
  `useZoomCore.ts` / `useZoomStage.ts` / `motionEngine.ts` / `Lightbox.fixtures.ts` /
  `Lightbox.test.ts` / `Lightbox.zoom.test.ts` / `index.ts` / `README.md`）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（契约级 + 缩放内核 + UIKit 分页 + Reduce Motion
  交叉淡化已移植；手势竞争/retarget 等细节见偏差）**
- 覆盖：fixtures **20** 条：default / closed / no-media / single-in-array / no-alt / className /
  caption / long-caption / gallery（中）/ gallery-first / gallery-last / gallery-default-index /
  gallery-index-out-of-range / gallery-captions（混合）/ video / video-autoplay / gallery-videos /
  zoom / zoom-gallery / zoom-caption
- 缩放内核文件：`zoomStage.ts`（纯几何，逐行移植）+ `useZoomCore.ts`（舞台/键盘/core API）+
  `useZoomStage.ts`（pinch / ctrl+wheel / 双击 / 惯性回弹 / 拖拽关闭）+ `motionEngine.ts`
  （**W10 起为共享 `packages/core/src/motion/animator` 的兼容适配层**，不再有私有内核；含
  Reduce Motion planner / 主题 tempo / WAAPI 合成器路径）+ `usePager.ts`（UIKit 分页：
  分页常量 / 积分器 / 释放规则 / 橡皮筋 / 轨道 translate / 缩放态边缘交接）+
  `Lightbox.zoom.test.ts` / `Lightbox.pager.test.ts`

## 自动化结果（2026-11-24）

- `node scripts/parity/parity-dom.mjs Lightbox`：**fixtures ✅ 20 / ❌ 0 · 组件 1/1**
- `node scripts/parity/parity-css.mjs Lightbox`：
  **keys 43 · ✅ 40 · ⚠️ 3 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**（2026-11-27 复跑）
  - ⚠️（ADR-4 已批准模式，4 个均为官方动态样式 → 类规则 + 内联变量）：
    `captionTogglePlaceShown`（`-webkit-line-clamp` / `inline-size`）、
    `captionTextBesideToggle`（`padding-inline-end`）、`position`（`inset-inline-start`）。
    官方编译产物同为「类 + 内联 CSS 变量」：Vue 版页面元素内联
    `--astryx-lightbox-page-offset: calc(i * (100% + 40px))`，L2 归一化后变量数量/值一致。
- `node_modules/.bin/vitest run packages/core/src/components/Lightbox`：**61/61 ✅**
  （`Lightbox.test.ts` 30 + `Lightbox.zoom.test.ts` 19：zoomStage 纯几何 12 + jsdom 手势 7
  + `Lightbox.pager.test.ts` 12：分页纯函数 7 + jsdom 拖拽翻页/受控滑动/Reduce Motion
  交叉淡化/单张无 pager 5）
- `node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json`：本目录严格模式错误
  **0**（修复前 8 条 error，见下「严格模式类型修正」）；并行期间全仓其它目录的临时报错
  （CheckboxList / DropdownMenu probe / Indicator 等）属**非本人范围**。

## 严格模式类型修正（2026-11-24）

本轮把 `vue-tsc` 严格模式（`strict` + `noUncheckedIndexedAccess`）下属于本目录的 8 条 error 清零；
全部按「官方真实输出 + 既有类型面」改绑定表达式，**没有** `as any` / `@ts-ignore` / 放宽公开类型：

| 位置 | 根因 | 修法 |
| --- | --- | --- |
| `Lightbox.vue` 分页页元素 `inert` | 绑定 `''`：空串不在 Vue 的 `Booleanish`（`boolean \| 'true' \| 'false'`）里 | `:inert="i !== index ? true : undefined"`，与官方 JSX `inert={i !== index ? true : undefined}` 同形。DOM 属性值两侧解析后同为 `""`（CSR `inert=""`；SSR 官方 `inert=""` / Vue 裸 `inert`），L2 归一化一致 |
| `Lightbox.vue` `<video controls>` | 布尔属性绑 `''`，同 `Booleanish` 类型错误 | `:controls="true"`（官方 JSX 布尔 `controls`）；React SSR `controls=""` ≡ Vue SSR 裸 `controls` |
| `Lightbox.vue` `<video :autoplay>` | 条件绑定写成 `'' : undefined` | `:autoplay="cond ? true : undefined"`（官方 `autoPlay={cond}`；`true` 输出、`false`/`undefined` 不输出） |
| `Lightbox.vue` caption 节点 | `mediaArray[i]` 在 `noUncheckedIndexedAccess` 下可能 `undefined`；父级 `v-if` 的窄化不跨 DOM 层级传播到子元素属性 | `mediaArray[i]?.caption`（`pageIndexes` 已保证 `i` 在 `[0, len)` 内；官方同位置直接取 `mediaArray[i].caption`） |
| `Lightbox.vue` 键盘平移 | `KEYBOARD_PAN_OFFSETS[event.key]` 被索引访问两次，第二次未被控制流窄化 | 先取局部 `const panOffset = KEYBOARD_PAN_OFFSETS[event.key]`，判 `!== undefined` 后解构 |
| `LightboxControl.vue` `icon` prop | 声明为 `string`，不满足 Icon/IconButton 的 `IconName \| NamespacedIconName \| IconType` | 改为官方 `ComponentProps<typeof Icon>['icon']` 的等价联合（`import type` 自 `../Icon` 公开入口），类型面与官方一致而非收窄成三个字面量 |
| `useLightbox.ts` `h(Lightbox, props)` | `lightboxProps` 声明为 `Record<string, unknown>`，无法匹配 `h` 的组件 props 重载 | `Lightbox.types.ts` 新增 `LightboxElementProps = LightboxProps & {onOpenChange?, onIndexChange?}`，`UseLightboxReturn.lightboxProps` 由宽松的 `Record<string, unknown>` **收窄**为该类型（Vue 增补导出，见 `index.ts`） |

## DOM / 结构对照

| 官方 DOM | Vue 版 | 结果 |
| --- | --- | --- |
| 根 `<dialog class="astryx-lightbox" data-astryx-layer-root aria-label=…>`（无 `role`/`aria-modal`） | 同左；`showModal()` 提供隐式 role 与模态语义 | ✅ |
| `<div data-astryx-media="dark">`（MediaTheme `display:contents`） | 复用 `theme/MediaTheme`（官方同名组件） | ✅ |
| `[data-lightbox-chrome]` × 2（close+prev / next+counter） | 同左，层级与顺序一致 | ✅ |
| `[data-lightbox-media]` > imageWrapper > track > `[data-lightbox-page][data-current]` > `[data-lightbox-page-media]` > img/video | 同左；非当前页 `inert` + `aria-hidden="true"`，邻页 `alt=""` | ✅ |
| 分页位置：官方 StyleX 动态样式内联 `--x-insetInlineStart: calc(i * (100% + 40px))` | 内联 `--astryx-lightbox-page-offset: calc(i * (100% + 40px))`（变量名不比较、值一致） | ✅ |
| caption：`[data-lightbox-caption]` > captionBody > Text(caption) + Link(more/less) | 同左；只有当前页带 id；非当前页 toggle 不渲染 | ✅ |
| zoom 目标：当前页 `[data-lightbox-page-media]` 上 `role=button tabindex=0 aria-pressed aria-label="Zoom"` | 同左；`aria-pressed` 初始 `"false"` | ✅ |
| 有 zoom 时控件包在 backing `<span>` 内（`place + controlBacking`） | 同左；图标颜色/镜像用内部类（官方为 stylex 类，归一化忽略） | ✅ |
| `media` 为空时官方 `return null` | 同样不渲染 `<dialog>` | ✅ |

## a11y / 焦点 / 关闭行为对照

| 官方行为 | Vue 版 | 结果 |
| --- | --- | --- |
| 原生 `<dialog>` + `showModal()`：top layer / 页面 inert / `::backdrop` | 同左；jsdom/旧浏览器回退 `open` 属性 + 手动首焦点 | ✅ |
| Escape 走共享关闭栈（`useLayerDismissal`，一次一层；IME 保护） | 复用 Layer 的关闭栈 | ✅ |
| `cancel`：先 `preventDefault`，再按关闭栈规则应答 | 同左；调用方 `onCancel` 优先（与官方 `{...props}` 顺序一致） | ✅ |
| Close 按钮 / 遮罩点击 → `onOpenChange(false)` | 同左（遮罩判定为官方 `isClickOutsideMedia` 简化版） | ⚠️ 见偏差 2 |
| 焦点包含（Tab 不出 dialog） | 复用 `composables/useFocusRegionContainment` | ✅ |
| 关闭/卸载时焦点返回 opener | 从查看器所属文档读取焦点，关闭及卸载使用共享 focusReturn | 待浏览器核验 |
| 导航按钮 `aria-label` = Previous / Next / Close；边界 `aria-disabled="true"` 且保持挂载 | 同左（IconButton `isDisabled`） | ✅ |
| 方向键跟随渲染方向（RTL 镜像） | 运行时 `getComputedStyle(dialog).direction`，与官方 `isRtlElement` 同语义 | ✅ |
| caption `aria-expanded` / `aria-controls`，dialog `aria-describedby` | 同左（id 由 `useLayerId` 生成，L2 归一化后引用关系一致） | ✅ |
| 视频：`aria-label=alt`、`controls`、`preload`（当前 `auto` / 邻页 `metadata`）、`autoplay` 条件 | 同左；翻页/关闭暂停非当前页视频 | ✅ |
| 缩放和翻页播报 | 通过 `announceInModal` 路由到查看器的 live region | 待浏览器核验 |
| 缩放：pinch / ctrl-wheel / 双击 / 惯性回弹 / 拖拽关闭 | **已移植** `useZoomCore` + `useZoomStage` + `zoomStage`：双指 pinch（越界 give + 回弹、保持指下点不动）、ctrl+wheel 虚拟 pinch（span 100 / `e^(−dy/100)`）、UIKit 双击（aspect-fill 至少 2×、已缩放回适配）、触摸 pan 惯性（UIScrollView 0.998 衰减 + 到边回弹）、拖拽关闭（照片跟手缩小 + 遮罩/控件分层淡化 + `data-zoom-dismissing` / `data-zoom-dragging`）、换页复位；键盘 `+`/`=`/`-`/`0` 与缩放态方向键平移保留 | ✅（动画主线程等偏差见下） |
| 触摸滑动翻页（`usePager`） | 官方框架无关的 pager 接入 Vue viewport/track。支持手势竞争、85ms 静止接管、连续触控板手势、尺寸变化接续动画、视频控制条保护，以及父组件拒绝换页时动画回退。 | 已接线，待浏览器验证 |

## 已登记偏差

1. **焦点返回**复用共享的输入方式追踪、原生对话框关闭后恢复和卸载修复。多文档及嵌套层的焦点归属待浏览器核验。
2. **遮罩点击**：细指针用按下或松开位置、照片显示和布局框、caption/Band 边界判断。触摸由共享 tap recognizer 处理，caption 控件的 PressTracker 可阻止单次祖先 tap。
3. **Caption 测量**：共享截断、尺寸及内容观察维护两行截断状态和按钮占位。展开后保留
   切换按钮及焦点，长说明滚动时为按钮预留宽度。末行适配使用官方 DOM Range 算法，
   覆盖文本、自定义块、生成内容与双向布局。尺寸变化需要缩小占位时在下一帧提交，
   对无法直接测量的排版在 Vue 提交后复核。
4. **i18n** 接入共享目录及英文回退，控件和播报随活动语言变化。
5. **事件边界**保留原生传播以支持文档监听器。固定版另外区分 React 合成事件传播。
6. **触摸命中区**：caption 切换按钮使用共享 PressTracker 和最小触摸命中范围。原生按钮支持 Enter、Space 和触摸点击。

## 缩放内核的已登记偏差（本轮新增）

1. **动画内核**：官方 `motion/animator`（5209 行）把 spring 采样成 WAAPI 关键帧在合成器播放；
   Vue 版同一份共享 animator（W10 起；浏览器支持 WAAPI 时同样烘焙关键帧进合成器，否则 rAF）。
   `Lightbox/motionEngine.ts` 只是旧调用形状的适配层（零消费者改动）；`::backdrop` 不透明度写成对话框上的
   CSS 变量 + 注入回退规则消费（SFC 样式未改，parity:css 不新增 ⚠️）。
2. **触摸单击和双击**：缩放与无缩放舞台均接共享 GestureHost。缩放单击依赖双击失败，caption 切换连接共享 PressTracker 和最小触摸命中范围，caption 与工具栏保留自己的原生点击。
3. **分页与缩放交接**：分页、缩放 pan、触摸与 ctrl-wheel pinch、下拖退出和动画按住接管均由共享 GestureHost 仲裁。缩放边缘及控件起点决定分页是否接管。滚动区内的并发手势、受控换页和触控板仍待浏览器核对。
4. **pinch 越界回弹的初速度**：✅ 已按官方从 pinch 释放的 scale 速度起弹
   （`useZoomStage` 把共享 pinch 速度经越界弹性换算为显示速度并传给 `settleTo({scaleVelocity})`；
   取消的手势为 0）。
5. **非 ctrl 触控板滚动平移**：连续滚轮由共享 pan 识别器接入，使用其释放速度；分档滚轮不触发平移。
6. **Reduce Motion**：✅ 已走共享 `motion/reducedMotionPlan`（含借用样式表 opacity / dip joins）：触摸释放或粗主指针下，
   位移在元素透明度为 0 时落值，只播 200ms 的 opacity「淡出 → 落值 → 淡入」交叉淡化；
   细指针/非触摸释放仍直接落值。本组件用于缩放落定、分页落定与受控换页。
7. **motion tempo**：✅ 共享 animator 对每个 spring 调 `resolveMotion`，主题 `--_astryx-motion-tempo` 生效。
8. **无布局引擎兜底**：SSR/jsdom 里 measure 用 1×1 兜底几何，使键盘/双击仍能切换
   `aria-pressed`；真实浏览器始终用实测盒。
9. **ResizeObserver**：旋转/尺寸变化时保持中心点与屏幕尺寸（逐行移植 `transformForResize`），
   观察 track 的尺寸；观察器为本地 `ResizeObserver`。

## 未覆盖 / 后续（GAP 依赖见 docs/09-known-gaps.md 与 docs/parity/temp-pending-triage.md）

- **Pager 浏览器验证**：关注缩放指针交接、连续触控板输入和合成器动画期间的尺寸变化。
- **Caption 浏览器验证**：复杂末行、生成内容、双向排版与缩小占位复核。
- **模态浏览器验证**覆盖本地化播报、多文档及嵌套层焦点、原生事件边界。
- 官方 `MediaTheme mode="auto"` / `MediaDarkPage`：Lightbox 固定 `dark`，与官方一致，无需覆盖。

## API 签名审计（2026-11-26 交接复跑）逐符号证据

- **`useLightbox`（`.` 与 `./Lightbox` 两个导出位）**：审计列为 `unresolved`（待展开本地）。
  逐项核对结论：**解析器限制，非源码差异**。逐行对齐 `src/Lightbox/useLightbox.tsx`（157 行）：
  - `open(index = 0)` 置索引并打开、`close` 关闭、`triggerProps`/`getTriggerProps` 的
    role/tabIndex/aria-haspopup/Enter/Space+preventDefault 语义逐条一致；
  - 官方 `element` 的受控接线（`isOpen`/`onOpenChange`/`media`/`index`/`onIndexChange`）
    与 Vue 版 `lightboxProps`/`element` 等价；类型化消费下展开顺序无观测差异
    （hook 管理键在类型层已被 Omit）。
  - 登记的 Vue 适配：`isOpen`/`index` 为 `Readonly<Ref>`、`element` 为 `ComputedRef<VNode>`、
    增补 `lightboxProps`（模板 `v-bind` 推荐形式）、options 接受 `MaybeRefOrGetter`（响应式，
    交接日志已记）。审计脚本无法展开这些 Vue 组合类型，故列 unresolved。
  - 运行时行为由 `Lightbox.test.ts` 的 `useLightbox` 用例覆盖（开关状态、索引、
    triggerProps、Enter 打开、lightboxProps 受控面）。
- **`Lightbox`（SFC，2 个导出位）**：`unresolved` 属解析器限制（SFC 比对适配器未登记）。
  本轮修复严格模式 TS 错误：图注布局 `flow.firstElementChild` 的 `Element` 类型
  按官方语义断言为 `HTMLElement`（该元素是组件自渲染的浮动占位）。
- **遗留已消解**：`Lightbox.pager.test.ts`「触摸向左拖过半页」此前因共享
  `composables/pagerController.ts` 释放-settle 链路失败（写入范围外，已上报 Lead）；
  2026-11-27 复跑 **已通过**（共享手势/分页文件的并行修复生效），全目录 61/61 ✅。

## 缩放/惯性/拖拽关闭对齐修正（2026-11-27 本轮）

逐函数对照官方 `useZoomStage.ts`（752 行）后修正的接线语义，全部可单测：

| 修正 | 官方证据 | 影响 |
| --- | --- | --- |
| 拖拽关闭 recognizer 的 `isEnabled` 曾被缩放开关门控 | 官方 `useZoomStage.ts:722` 只读 `dismiss.isEnabled` | **hasZoom=false 的触摸查看器此前无法下滑关闭**（真 bug）；已修并加回归用例 |
| 照片元素绑定（`refreshElements`）曾随缩放开关门控，`measure()` 返回 null | 官方 `contentRef` 始终挂在当前页 img（`Lightbox.tsx:2354`） | 无缩放时拖拽关闭 photos 不跟手/不启动；已修 |
| 惯性 coast 曾用本地副本 + `animator.play` | 官方 `animator.decay(coast(animator, …))`（`useZoomStage.ts:259`） | 改用共享 `motion/coast` + `animator.decay`：Reduce Motion 下动量保持运动、越界弹回带 `isTransition` 走交叉淡化、边缘 spring 过主题 tempo、每属性 `SETTLE_THRESHOLD` |
| pinch 越界求导步进 `max(raw·1e-4, 1e-6)` | 官方恰为 `raw * 1e-4`（`:441`） | 极小 raw 下的 give 换算微差；已逐字对齐 |
| pinch `allowedPointerTypes` 曾含 mouse | 官方 `PINCH_POINTERS=['touch']`（`:153`）；滚动输入不受指针类型过滤 | ctrl+wheel 仍工作（共享 recognizer 对 scroll 接触只看 scrollTypes）；已对齐 |
| itemKey 换页曾取消全部识别器 + 全量 reset | 官方 itemKey effect 仅清 dismiss 会话/leaving/属性（`:727`） | 已对齐；core 的 itemKey watch 负责照片复位 |
| 舞台 `reset()` 曾无条件清会话 | 官方 reset 仅在 leaving 时操作（`:738`） | 已对齐 |
| 遮罩模糊恢复无计数守卫 | 官方 `backdropMovesRef`：落定只在之后未再移动时恢复模糊（`Lightbox.tsx:1312,1984`） | 已移植计数守卫 |
| `dismissCommits` 本地重实现 | 官方 `resolveSnapPoint`（`zoomStage.ts:443`） | 改用共享 `motion/resolveSnapPoint` 逐字调用；删除本地 `coastCurves`/`solveDecay`/`decayRestDistance`/`projectDistance`/`nearestSnapIndex` 副本（数值已验证等价，避免漂移） |

spring 连续性审计结论（无需修正）：键盘缩放/平移均读 `targetRef`（模型值，
UIKit 式连续）；`settleTo` 的 scale 速度按位移比例分配 x/y/scale；itemKey/resize
retarget 路径与官方一致。pager 的 catch（85ms `catchStopMs`）/trackpad 单次一页/
静止释放窗口均在共享 `pagerController.ts` 内实现并经 `usePager.ts` 接线生效。
## Pre-blur 按压落焦快照（2026-11-28，跨引擎偏差修复）

与 BottomSheet 同一机理（详见 `docs/parity/BottomSheet.md` 同名小节）：WebKit 从不用
鼠标聚焦 button，按压瞬间已聚焦的触发器先被 blur 到 body，打开 Lightbox 时官方
opener 捕获点（`document.activeElement`）拿到的已是 body，关闭时焦点归还无处落地
——官方 React 在 WebKit 同样失守。本移植经 `capturePressFocus(doc)`（`Lightbox.vue`
打开路径与挂载时安装，捕获期 pointerdown/mousedown 快照按压时真实焦点）+
`prePressOpener(doc)` 在 show 时 activeElement 搁浅于页面根的情形下回补快照。
Chromium/Firefox 无此模糊化，快照永不启用，行为与官方逐字一致。
**这是 parity-plus 跨引擎修复，非官方分歧。**
