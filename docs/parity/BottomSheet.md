# BottomSheet 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` `src/BottomSheet/`：`BottomSheet.tsx`（1384 行）+
  `BottomSheetPanel.tsx`（1375）+ `bottomSheetStack.ts`（2017）+ `useSheetGestures.ts`（2086）+
  `snapOffsets.ts`（245）+ `BottomSheetEdgeTint.tsx` + `BottomSheet.doc.mjs`
- Vue 实现：`packages/core/src/components/BottomSheet/`（`BottomSheet.vue` / `BottomSheetPanel.vue` /
  `BottomSheetSwitcher.vue` / `.types.ts` / `snapOffsets.ts` / `BottomSheetSwitcher.context.ts` /
  `useSettledOpen.ts` / `useSheetGestures.ts` / `.fixtures.ts` / `.test.ts` / `index.ts` / `README.md`）
- 本轮源码接入速度手势、滚动区交接、动态预留、peek scrim 及独立 sheet 替换。下列自动化结果为既有记录，本轮未运行。
- 覆盖：fixtures 12 条：default / closed / height(hug·tall·数字) / snapPoints（0.5、'320px'、'50%'）/
  hasScrim=false / purpose(form·required) / padding(0·2) / className

## 自动化结果（2026-11-24）

- `node scripts/parity/parity-dom.mjs BottomSheet`：**fixtures ✅ 12 / ❌ 0**
- `node scripts/parity/parity-css.mjs BottomSheet`：**keys 44 · ✅ 40 · ⚠️ 4
  · ⚠️ 声明面占位 3 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
  - 堆叠实现后 `positionerStackMotion` / `positionerReceded1` / `positionerReceded2`
    由占位转为实际消费（✅）；`sheet` / `sheetClosingCrossFade` / `scrimClosing`
    的 cross-fade/关闭时机声明在当次验收时为占位。
  - ⚠️ `handleBar` / `tallKeyboardContent` 的 `content`：官方 spec 归一为空字符串，而我们声明的
    `content: ''` 原始值仍带引号（parity 工具对「官方空值」无法等价匹配；声明本身是官方同值）。
  - ⚠️ `keyboardInset`：官方动态值 `inset` → `var(--astryx-bottom-sheet-keyboard-inset)`（ADR-4 已批准模式）。
- `node_modules/.bin/vitest run packages/core/src/components/BottomSheet`：**24/24 ✅**（含 `snapOffsets` 纯函数、拖拽用例、stub visualViewport 的 tall sheet 键盘 inset 用例，以及 W10-A06 新增的 2 例键盘 ride：Gboard show/hide slide + iOS UIKit 键盘 spring）
- `node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json`：本组件文件无错误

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
| 关闭先播退出过渡（panel `--closing`），结束后离开原生宿主 | `waitForExit`依据 transform/opacity、实测过渡时长或滑动弹簧完成信号 | 尚未验证 |
| **snapPoints 吸附**：官方 useSheetGestures 支持多 detent（视口比例/px/百分比）、去重、peek、速度弹簧、橡皮筋、滚动区联动布局高度 | `useSheetGestures` 和 `snapOffsets` 接入速度投影、吸附 spring、原生滚动边缘交接、布局高度和滚动位置保持、橡皮筋及 peek scrim | ⚠️ 部分 |
| 拖拽跟手、抓握条 `touch-action: pinch-zoom; cursor: grab`、`aria-hidden` | 抓握条使用 pointer 事件，滚动区使用 touch 事件 | 源码已接线 |
| 多次 sheet 堆叠（recede/covered/让位、scrim 交接、replace handoff） | 同提交、同文档与同模态性的独立 sheet 单开单关时，对齐后淡出旧面板，并把 opener 移交给新面板。按压来源参与替换判定，同批关完后只归还一次焦点。处理中途返回旧面板，以及新面板关闭后清理被替换面板 | ⚠️ 部分 |
| useMobileKeyboard（tall 键盘 inset / ride）、BottomSheetEdgeTint | **inset + ride 已接线**：tall sheet 订阅键盘高度，在滚动区内容末尾预留 inset（`--astryx-bottom-sheet-keyboard-inset` + `--keyboard-inset` 类），并 reveal 聚焦控件；reveal 滚动由内容骑 Gboard 的 show slide 曲线，hide slide 期间保留 inset 并让内容骑回静止位置、slide 结束后一次性提交；无 guide 的触摸浏览器走 `KEYBOARD_SPRING`。BottomSheetEdgeTint 在两种宿主呈现期间渲染，使用官方 12px WebKit 取色区以及主题表面颜色 | 源码已接线 |

## props API 差异（审计残留说明）

- **联合分支**：官方 `BottomSheetProps = Standalone | Switcher`。`BottomSheet.vue` 声明
  `BottomSheetRuntimeProps`：独立分支的 `isOpen` / `onOpenChange` 放宽为可选——Vue 消费方用
  `v-model:is-open` / `@open-change` 事件替代回调 prop（`onOpenChange` prop 仍保留）。
  `sheetId?: never` 守卫与 Switcher 分支的 `isOpen?/onOpenChange?/hasScrim?: never` 与官方逐字一致。
- **`ref`**：官方 `ref` 转发到面板 `<div>`；Vue 经 `defineExpose({el, dialogEl})` 暴露同一元素，
  属模板 ref 惯例，不重复声明 `ref` prop。

## 已登记偏差

1. **拖拽/吸附**。Detent 释放按速度选位并使用 spring。接受触摸滑动关闭后，以手势速度启动 `sheetDismissSwipe`，宿主等动画完成后关闭 dialog。
2. **滚动区**。接入共享溢出与键盘可达性测量，滚动边缘可把触摸拖动移交给面板。
3. **橡皮筋预留**。SSR 使用 48px，粗指针命名高度按视口 40% 扩展，最小 48px。
4. **替换**。同提交独立 sheet 先保留打开姿态。较高的旧面板向新面板静止顶边移动，等对齐和进入完成后才淡出。减弱动态效果时省略对齐位移。按压来源沿用 1000ms 的窗口，已消费的按压不再触发下一次替换。反向替换从当前视觉位置恢复旧面板并重排原生 dialog。触摸关闭的 scrim 使用共享 dismiss spring 的时长以及离开视口时归零的 CSS 曲线。
5. **`content` 空值 ⚠️**：parity 工具无法把官方空字符串与声明值等价（见上）。
6. **tint**：`BottomSheetEdgeTint.vue` 跟随宿主呈现与退场，应用表面色变量（包括主题切换）和透明掩膜，保留 WebKit 底部边缘取色。
7. **useMobileKeyboard（W9-softkb）**：`composables/useMobileKeyboard` 已接线到 `BottomSheetPanel`
   （`move:'ride'`、`inset:true`、48px clearance，`height==='tall'` 且面板呈现时启用：
   - 键盘上报时计算 `inset = body.bottom − (键盘上沿 − 48)`，写到内容盒内联
     `--astryx-bottom-sheet-keyboard-inset`，内容盒加 `astryx-bottom-sheet__content--keyboard-inset`
     （官方 `styles.keyboardInset` 的 `::after` block-size）；
   - 聚焦文本控件 reveal 进键盘上方安全带；键盘落下时清 inset 并恢复 body 滚动位置；
   - 拖拽开始时 dismiss 键盘。
   **W10-A06 起 ride 已接线**（`packages/core/src/motion/` + `composables/rideKeyboard.ts`）：
   - Gboard show slide：`scrollControlIntoSafeArea` 立即落位滚动区，内容先画回旧位置，
     再按 `getKeyboardLayoutGuide` 发布给这次 transition 的 slide 曲线（Gboard `showMs 267` /
     `showCurve [0.1,0,0,1]`）骑到新位置；
   - Gboard hide slide：slide 期间保留 inset（`isHoldingHide`），内容按 `hideMs 167` /
     `hideCurve [0.3,0.1,0.2,0.9]` 骑回静止滚动位置，slide 结束后一次性提交 inset/滚动；
   - 无 guide 的触摸浏览器（iOS Safari / Firefox for Android）：键盘消失上报后用
     `KEYBOARD_SPRING`（mass 1 / stiffness 555.0265 / damping 47.118）骑回，落定再提交；
   - Reduce Motion 由共享 animator 政策接管（粗指针 200ms 交叉淡化 / 细指针立即）。
   共享键盘路径现接入 document scroll 恢复、尺寸与 DOM 变动后的 reveal、reveal pan 观察及键盘关闭期间的焦点暂存。
   手持设备和复杂叠放的焦点顺序仍待核验。见 `docs/parity/composables.md` §4/§6。

## 未覆盖 / 后续（GAP 依赖见 docs/09-known-gaps.md 与 docs/parity/temp-pending-triage.md）

- 嵌套 sheet 跟随父 sheet 的呈现状态，保留自己的受控状态。父级关闭时不留下不可见的原生模态。
- 卸载通过共享焦点修复在提交后检查焦点是否脱落，并兼顾被揭露的对话框。
- 同提交替换、嵌套焦点顺序及 CSS 过渡中断仍待真实浏览器复核。
- 触摸入场 input hold 及剩余键盘/焦点协调。

非模态 sheet 在外部模态阻挡时延后进入原生顶层。外部模态关闭或卸载后再提升，并保留当前焦点。此轮未执行验收。

独立 sheet 和 legacy switcher 都向共享注册表提供模态出口。Switcher 交接时只发布已呈现的活动 step。

同批关闭一组模态 sheet 时，最后一个原生 dialog 离开后返回最底层的焦点目标。Scrim 归属按打开顺序，交接将过渡时长冻结两帧。
