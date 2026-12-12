# BottomSheet 一致性报告

## Astryx 0.7.23 减少动态效果复核

- 系统或主题开启减少动态效果时，粗指针关闭或触摸滑动关闭会原地淡出 200ms。拖动关闭保留手指释放处的位置，结束时清除位移。
- 退出等待 opacity，入场等待 transform。普通触摸滑动只有在支持 Web Animations 时才播放弹簧退场。
- 新增 4 组挂载测试，覆盖系统、主题、粗指针和细指针设备上的触摸。SSR 对照 BottomSheet 12/12、BottomSheetSwitcher 3/3 通过。44 个样式键中 43 项一致，仅剩 keyboardInset 动态值提示。

## 历史移植记录

- 官方来源：`@astryxdesign/core@0.7.17` `src/BottomSheet/`：`BottomSheet.tsx`（1384 行）+
  `BottomSheetPanel.tsx`（1375）+ `bottomSheetStack.ts`（2017）+ `useSheetGestures.ts`（2086）+
  `snapOffsets.ts`（245）+ `BottomSheetEdgeTint.tsx` + `BottomSheet.doc.mjs`
- Vue 实现：`packages/core/src/components/BottomSheet/`（`BottomSheet.vue` / `BottomSheetPanel.vue` /
  `BottomSheetSwitcher.vue` / `.types.ts` / `snapOffsets.ts` / `BottomSheetSwitcher.context.ts` /
  `useSettledOpen.ts` / `useSheetGestures.ts` / `.fixtures.ts` / `.test.ts` / `index.ts` / `README.md`）
- 本轮源码接入速度手势、滚动区交接、动态预留、peek scrim 及独立 sheet 替换；2026-11-27 手势复核轮补齐 mouse/pen body pull-down，并重跑下列自动化。
- 覆盖：fixtures 12 条：default / closed / height(hug·tall·数字) / snapPoints（0.5、'320px'、'50%'）/
  hasScrim=false / purpose(form·required) / padding(0·2) / className

## 自动化结果（2026-11-28，注册表移植轮）

- `node_modules/.bin/vitest run packages/core/src/components/BottomSheet`：**28/28 ✅**
  （含 5 例栈行为：单层无 data-sheet-stack、堆叠 recede/inert/单 scrim、Escape 只关顶层、
  replace 配对交接、关闭组焦点归还一次；含 2 例 mouse body pull-down slop/方向回归）
- `node_modules/.bin/vitest run packages/core/src/components/Layer packages/core/src/components/Drawer
  packages/core/src/components/Dialog packages/core/src/components/PowerSearch`：**131/131 ✅**（无回归）
- `node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json`：**0 错误**（2026-11-27 手势复核轮）。
- `node scripts/parity/parity-dom.mjs BottomSheet`：fixtures **12/12 ✅**；`node scripts/parity/parity-css.mjs BottomSheet`：
  keys 44 · ✅ 41 · ⚠️ 3 · ❌ 0（⚠️ 为 cross-fade 声明面占位与 keyboardInset 动态变量，均已登记）。

## 真实 Chromium 手势复核（2026-11-27）

- 本轮补齐官方 `useSheetGestures.ts:1513-1587` 的 **mouse/pen body at-top pull-down**：
  在滚动链全部位于顶部时先 armed，超过 8px slop 才以原 pointerdown 位置为锚晋升为 sheet drag，
  并对 body 取得 pointer capture；向上移动会解除 armed，避免抢占内容滚动。抓握条 pointerdown
  同时按官方 `preventDefault()`，避免点按夺走表控件焦点。
- Playwright/Chromium 探针（HugHeight，900×800）：sheet 静止后从 body 下拉 420px，
  body 成功 `setPointerCapture`，panel 依次写入 `translateY(84/168/252/336/420px)`，
  release 后进入 `--closing` 并隐藏；从抓握条静止下拉同样关闭。jsdom 回归为 28/28。
- `scripts/parity/browser-acceptance.mjs --scenario bottom-sheet.escape-focus-drag-dismiss`
  目前仍红的原因已定位到**输入时序而非组件 dismissal 语义**：场景只等 dialog/handle visible，
  不等入场运动静止。HugHeight 静止 top=490、高 358；官方 `@starting-style` 使初始 top=848。
  实测一次 drag 起始 handle center y=802.8（viewport 高 800），pointerdown 命中 `html`；
  另一次 center y≈602 时实际命中移动中的 body 标题而不是 handle。官方
  `BottomSheetDetent.interaction.browser.spec.ts` 的 `openSheet()` 在量取 handle 前显式
  `waitForRest(sheet)`，再用 touchDriver 播放 flick。也就是说 mouse 本身并非不支持 dismiss；
  是 harness 在入场途中对移动/屏外坐标按下，不构成官方意义上的有效抓取。harness 修正权属 Lead，
  本组件不按该无效输入伪造修复。

## 触摸释放语义逐字移植 + 按压落焦快照（2026-11-28 第二轮）

### 触摸/鼠标释放判定移植（exact port，非加强）

对照官方 `useSheetGestures.ts` `endDrag`（`:1467-1510`）与 `settleFromDrag`（`:1135-1260`）
修复四处分歧：

1. **释放位置用原始拖拽行程**：`resolveSnapPoint` 的 `position` 改为
   `Math.max(0, state.base + (y - state.start))`（官方 `Math.max(0, baseOffset + delta)`），
   不再用渲染态 `state.offset`——magnetize/rubber-band 会把渲染偏移扭曲得偏离手指，
   临近 detent 时最近吸附点永远算不到 dismiss 位置。鼠标路径的投影同样改用该值。
2. **释放前补最后一个速度采样**：抬指位置与最后采样不同步时先
   `tracker.add(0, y, time)` 再读 `velocity(time)`（官方 `:1486-1489`）；否则按住静止
   超过 stillness 窗口后释放速度恒为 0。单位链与官方等价：官方 `velocity/1000`（px/ms）
   在触摸路径 `resolveSnapPoint` 处乘回 1000、鼠标路径乘 `PROJECTION_FACTOR`（ms）；
   本移植保持 px/s 贯穿，仅在鼠标投影处 `/1000` 换算，数值恒等。
3. **syntheticTouch 守卫**：触摸拖拽完全忽略 `pointerup/pointercancel/lostpointercapture`，
   release 归 touchend 所有（官方 `:1473-1478`）——否则 WebKit 认领手势时的
   `pointercancel` 会把 sheet 在半拉途中 settle。触摸拖拽不再取 pointer capture
   （iOS 上 `Touch.identifier` 与活动 pointer 同号，capture 会被 WebKit 立即收回，
   `lostpointercapture` 随即误杀刚开始的拖拽）；触摸路径 `begin` 传 `synthetic: true`。
4. **swipe 退出完成修复（移植中发现的 Vue 侧既有 bug，超出官方分歧清单）**：
   swipe 退场动画落定后 `isSwipeExiting` 未翻回 false，panel 永远等不到退出完成、
   sheet 不会卸载、焦点不还。现落定回调先清标志再 `onSwipeExitSettled()`。

验证：`vitest run packages/core/src/components/BottomSheet` **28/28 ✅**；
`composables` **252/252 ✅**；`browser-acceptance --scenario bottom-sheet.escape-focus-drag-dismiss`
（desktop chromium）**PASS**；按官方 `waitForRest` 方法学的 CDP trusted-touch 探针
（HugHeight，Pixel 7，静止后量取 handle，380px/5 步快速下滑）**3/3 dismiss + 焦点归还 ✅**。

### `touch.bottom-sheet-drag-dismiss`（mobile-touch）仍红：harness 输入时序缺陷

与上文 desktop 场景同源的输入时序问题，但 touch 场景**没有** desktop 场景已加的
`waitForStableBoundingBox`：场景只等 dialog/handle visible 就量取 handle 中心，实测
量取发生在 tap 后 14-25ms——此时 sheet 仍在 410ms 入场 transition 中（`@starting-style`
translateY(100%)），handle 中心确定性落在 y≈1176（Pixel 7 viewport 高 839 之外），
CDP touch 输入命中屏外/根元素，组件全程收不到任何 pointerdown/touchstart
（已用 console 探针实证：harness 全程无一次事件到达组件；对照组静止后量取则 3/3 通过）。
官方 spec 的 `openSheet()` 量取前显式 `waitForRest(sheet)`。harness 修正权属 Lead
（`scripts/parity/**` 不在本组件写入范围），本组件不按无效输入伪造修复。

### Pre-blur 按压落焦快照（`capturePressFocus`/`prePressOpener`，跨引擎偏差修复）

WebKit 从不用鼠标聚焦 button：mousedown 默认动作把焦点移往最近可聚焦祖先，
button 不在其列——已聚焦的触发器在按压瞬间先被 blur 到 body，而打开 sheet 的
click 还没派发。等到 `showModal()` 时读 `document.activeElement`（官方 opener
捕获点）拿到的已是 body，焦点归还无处落地（官方 React 在 WebKit 同样失守）。
本移植在捕获期 pointerdown/mousedown 快照按压时的真实焦点（`utils/focusReturn.ts`），
show 时若 activeElement 搁浅在页面根则按契约回补快照。Chromium/Firefox 无此模糊化，
快照永不启用，行为与官方逐字一致。**这是 parity-plus 跨引擎修复，非官方分歧。**

## 本轮结构变更（bottomSheetStack 逐字移植）

`bottomSheetStack.ts` 现在是官方 0.7.17 同名文件（2017 行）的**逐字移植**，仅三类适配：

1. 导入路径换成 Vue 仓库布局（`../../utils/focusReturn` / `../../composables/nodeType` /
   `../../utils/sharedRealm` / `../Layer/modalOutlet`，签名逐个核对一致）；
2. jsdom 没有 `HTMLDialogElement.showModal/show/close`（连方法都不存在）：四处调用点包为
   `nativeShowModal/nativeShow/nativeClose`，浏览器中直通原生、jsdom 退化为 `open` 属性反射；
3. `noUncheckedIndexedAccess` 下对 length 已守护的数组下标加非空断言（无语义变化）。

由此落地的官方语义（此前为 host 侧简化编排，已删除）：

- **rank = {batch, seq}** 的打开顺序排序；同批文档顺序用 `getTreeAnchor() ?? getElement()`
  的 `compareDocumentPosition` 决定；`rankByKey` 记忆跨卸载重注册保留次序。
- **顶层顺序校正**（`reconcileTopLayer`）：绘制前 close+reshow 乱序 dialog，重排期间用
  autofocus delegate 保住正在输入的焦点元素；重排后 `notifyTopLayerEntry()`。
- **replace 配对**（`detectReplace`）：同一批次恰好一开一关、关闭方是顶层、按压制动者
  （1s 窗口）或焦点在关闭方内；replacer 收养 opener、`data-autofocus` 优先聚焦；
  `reportBottomSheetMotion` 驱动 covered→aligning→fading 交接，测量用
  `restingTopOfPanel`（DOMMatrixReadOnly 去除行进中位移）。
- **关闭组**（closing together）：同批关闭且下方无打开 sheet 时，焦点在所有成员离开后
  归还一次到底部的 return target。
- **deferred 非模态**：非模态 sheet 在不含它的模态打开期间以 `show()` 呈现并挂
  MutationObserver/close 监听，模态消失后以 `showPopover()` 再呈现并保持焦点。
- **showSheetHostNonModal**：popover 期间给 panel 挂 autofocus 使各引擎聚焦步骤一致；
  `firstSequentiallyFocusable` + `nativeShowFocusesContainer` 探测处理 Chromium/Firefox
  容器聚焦差异。
- **scrim**：`writeScrimOpacity` 双 rAF pin 0s 时长，拥有者切换无淡入淡出；
  `isScrimHandoff` / `isScrimTakenOver` 视图字段驱动即时交接。

宿主侧（`BottomSheet.vue`）按官方 `StandaloneBottomSheet` 契约重接线：

- post-flush 提交中 `registerBottomSheet`（show/hide/focus/getReturnTarget/onView/replaceable
  全部注册表回调化）；`setBottomSheetOpen` 上报受控开合；卸载清理含
  `prepareFocusRepairOnRemoval` 修复链。
- `panelState` 完全由受控态 + 栈视图派生（官方判别联合：`open/retained/exiting/hidden`），
  `isCloseSettled` 渲染期标志复刻「注册表应答前保持打开姿态」。
- 退出完成逻辑逐字移植：depth>0 保焦点、关闭组、reveal/opener/finalFocus 三级归还。
- 退出输入保持改为官方语义：`isExitHeld`（退出且非 replace 且 close 已落定）期间
  `holdInput(scope: 'layer', focus: 'kept-inside')`。

`BottomSheetPanel.vue`：state prop 换为官方判别联合对象；新增 motion 生命周期——
entering/aligning/fading/exiting 各自动等待 governing 过渡（transitionend/cancel +
实测时长兜底，swipe 退场等动画器信号）并向宿主发 `motionStart/motionComplete`；
retained 对齐位移按官方方式命令式写入元素（reduced motion 不对齐）。

## DOM 对照（官方 SSR 结构逐节点复刻）

```
<dialog aria-label data-astryx-layer-root [popover="manual"] [role="alertdialog"]>   ← 无稳定类名（官方只有哈希类）
  <div tabindex="-1" class="astryx-bottom-sheet" style="--_sheet-budget:62dvh;--_sheet-reserve:48px">
    <div class="astryx-bottom-sheet-handle" style="touch-action:pinch-zoom;cursor:grab" aria-hidden="true" />
    <div role="group" aria-label={label} data-scroll-axis="both" data-scroll-inline-start/end
         data-scroll-block-start/end="true" style="--x-overflowX:auto;--x-overflowY:auto;overscroll-behavior-x/y:auto">
      <div data-scroll-content="">{children}</div>
```

- 高度预算：`--_sheet-budget` = hug/tall → 92dvh，capped → 62dvh，数字 → px；`--_sheet-reserve` = 48px（SSR 无触摸指针时的 MIN_RESERVE）。
- body 由 `useScrollableArea` 输出 `data-scroll-*` 与内联溢出变量；挂载后按滚动内容测量边缘、键盘可达性及可滚动轴。
- `hug` 面板：`height: fit-content` + `max-height: calc(92dvh + reserve)`；其余用 `calc(budget + reserve)`。

## a11y / 焦点行为对照

| 官方行为 | Vue 版 | 结果 |
| --- | --- | --- |
| 模态：`showModal()` + `::backdrop` + 页面 inert + 焦点包含 + 滚动锁；非模态：`showPopover('manual')` | 同左 + 无原生 API 回退 `open` 属性 | ✅ |
| `aria-label=label`；required+modal → role=alertdialog；aria-modal 只在打开时 | 同左 | ✅ |
| 打开时优先可用的 data-autofocus；关闭后还给 opener/finalFocusRef | 按打开、替换、揭露分流。非模态关闭仅在仍持有焦点时返回 opener；finalFocusRef 可以明确覆盖。被覆盖的模态关闭时保留顶层焦点 | 源码已接线 |
| Escape 交给共享关闭栈；required 吞键；`cancel` preventDefault 后按栈规则 | 复用 Layer `useLayerDismissal` | ✅ |
| scrim 点击：purpose=info；点击目标是 dialog 本身 | 同左 | ✅ |
| 服务端/水合首帧关闭；水合后首次打开「静默」 | `useIsHydrating` + `useSettledOpen` | ✅ |
| 关闭先播退出过渡（panel `--closing`），结束后离开原生宿主 | panel 运动生命周期等待 governing 过渡或 swipe 动画器信号，完成后 `hideSheetHost` | ✅ 26/26 |
| **snapPoints 吸附**：官方 useSheetGestures 支持多 detent（视口比例/px/百分比）、去重、peek、速度弹簧、橡皮筋、滚动区联动布局高度 | `useSheetGestures` 和 `snapOffsets` 接入速度投影、吸附 spring、原生滚动边缘交接、布局高度和滚动位置保持、橡皮筋及 peek scrim | ⚠️ 部分 |
| 拖拽跟手、抓握条 `touch-action: pinch-zoom; cursor: grab`、`aria-hidden` | 抓握条使用 pointer 事件，滚动区使用 touch 事件 | 源码已接线 |
| 多次 sheet 堆叠（recede/covered/让位、scrim 交接、replace handoff） | **bottomSheetStack.ts 逐字移植**：rank 排序 / 顶层校正 / replace 配对与交接 / 关闭组 / scrim 归属全部走注册表；host 只按 view 渲染 | ✅ 26/26 |
| useMobileKeyboard（tall 键盘 inset / ride）、BottomSheetEdgeTint | **inset + ride 已接线**：tall sheet 订阅键盘高度，在滚动区内容末尾预留 inset（`--astryx-bottom-sheet-keyboard-inset` + `--keyboard-inset` 类），并 reveal 聚焦控件；reveal 滚动由内容骑 Gboard 的 show slide 曲线，hide slide 期间保留 inset 并让内容骑回静止位置、slide 结束后一次性提交；无 guide 的触摸浏览器走 `KEYBOARD_SPRING`。BottomSheetEdgeTint 在两种宿主呈现期间渲染，使用官方 12px WebKit 取色区以及主题表面颜色 | 源码已接线 |

## props API 差异（审计残留说明）

- **联合分支**：官方 `BottomSheetProps = Standalone | Switcher`。`BottomSheet.vue` 声明
  `BottomSheetRuntimeProps`：独立分支的 `isOpen` / `onOpenChange` 放宽为可选——Vue 消费方用
  `v-model:is-open` / `@open-change` 事件替代回调 prop（`onOpenChange` prop 仍保留）。
  `sheetId?: never` 守卫与 Switcher 分支的 `isOpen?/onOpenChange?/hasScrim?: never` 与官方逐字一致。
- **`ref`**：官方 `ref` 转发到面板 `<div>`；Vue 经 `defineExpose({el, dialogEl})` 暴露同一元素，
  属模板 ref 惯例，不重复声明 `ref` prop。

## 已登记偏差

1. **批次封口的调度差异（框架性）**：官方以「一个 React 提交 = 一个批次」，passive effect
   里 `sealBottomSheetBatch()` 提前封批；Vue 无逐提交被动效应，完全依赖注册表内的
   microtask 兜底封口（注册/开合上报时排定）。效果：一个 Vue flush 级联 = 一个批次。
   单任务内多次同步 flush 的极端交叠与官方略有出入，jsdom 可测路径已验证一致。
2. **switcher step 不注册（偏差收窄中）**：官方由 BottomSheetSwitcher 把**整个 flow 注册为
   一条栈层级**（`getTreeAnchor` 为 flow 包裹元素，step 切换时 `notifyBottomSheetHostChanged`
   更换实现 dialog）；Vue 版 step 当前**不参与** sheet 栈注册表（避免同 flow step 互相
   错误堆叠/后退），step 呈现仍由 switcher 相位机 + `presentStepModally` /
   `presentWithClearScrim` / `hideSheetHost` 驱动。后果：跨 sheet（flow 外的 standalone
   sheet 压在 flow 上）的后退/scrim 交接对 switcher 不生效。switcher 官方已废弃。
3. **拖拽/吸附**：detent 释放按速度选位并使用 spring；swipe 关闭由手势钩内动画器驱动，
   panel 运动生命周期等其落定信号（官方由 panel 布局效果起动画，结构不同、时序等价）。
4. **滚动区/橡皮筋/键盘**：沿用前轮已接线状态（见下），未在本轮变更。
5. **`content` 空值 ⚠️**：parity 工具无法把官方空字符串与声明值等价（见上）。
6. **非模态 deferred/顶层促进**：注册表逻辑已逐字移植；jsdom 无 popover 实现，
   `showPopover` 不存在时按官方同一路径退化 `show()`，deferred 分支在 jsdom 不可达，
   需真实浏览器复核。
7. **顶层顺序校正**：`reconcileTopLayer` 逐字移植，jsdom 中 close/show 为属性反射、
   无原生 top-layer 次序，重排焦点保持（autofocus delegate）逻辑可测但原生次序本身
   不可在 jsdom 验证。

## 未覆盖 / 后续（GAP 依赖见 docs/09-known-gaps.md 与 docs/parity/temp-pending-triage.md）

- 嵌套 sheet 跟随父 sheet 的呈现状态，保留自己的受控状态。父级关闭时不留下不可见的原生模态。
- 卸载通过共享焦点修复在提交后检查焦点是否脱落，并兼顾被揭露的对话框。
- 同提交替换、嵌套焦点顺序及 CSS 过渡中断仍待真实浏览器复核。
- 触摸入场 input hold 及剩余键盘/焦点协调。

非模态 sheet 在外部模态阻挡时延后进入原生顶层。外部模态关闭或卸载后再提升，并保留当前焦点。此轮未执行验收。

独立 sheet 和 legacy switcher 都向共享注册表提供模态出口。Switcher 交接时只发布已呈现的活动 step。

同批关闭一组模态 sheet 时，最后一个原生 dialog 离开后返回最底层的焦点目标。Scrim 归属按打开顺序，交接将过渡时长冻结两帧。
