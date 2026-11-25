# Switch 一致性报告

- 官方来源：`packages/core/src/Switch/Switch.tsx`（1194 行）+ `useSwitchTouch.ts`（41KB）+
  `switchTouch.ts` + `switchFill.ts` + `switch.markers.stylex.ts` + `index.ts` + `Switch.doc.mjs`
- Vue 实现：`packages/core/src/components/Switch/`（`Switch.vue`）
- 结论：**DOM ✅（18/18）/ 样式 ✅（0 ❌，2 处工具级 ⚠️ + 1 处占位）/ 行为 ✅**（`useSwitchTouch` 触摸/拖拽内核已移植；动画主线程等已登记偏差见下）
- 覆盖：fixtures 18 条；on/off、size（md/sm）、isDisabled（on/off）、labelPosition=start、
  labelSpacing=spread、description、isLabelHidden、isOptional、isRequired、width（number/string）、
  htmlName（含 disabled）、status error、loading
- 验收命令与结果（2026-11-24，W8 触摸内核补齐后）：
  - `node_modules/.bin/vitest run packages/core/src/components/Switch` → **29 passed**（`Switch.test.ts` 16 + `Switch.touch.test.ts` 13）
  - `node scripts/parity/parity-dom.mjs Switch` → **fixtures 18/18 ✅**
  - `node scripts/parity/parity-css.mjs Switch` → **keys 31 · ✅ 29 · ⚠️ 2 · ❌ 0 · 多余属性 0**

## role="switch" / aria-checked 对照结论（重点）

官方 **不输出 `aria-checked`**：开关是 `<input type="checkbox" role="switch">`，
**原生 `checked` 状态经 `role="switch"` 暴露**，再写 `aria-checked` 会与原生状态重复、
可能 desync（与 CheckboxInput 不确定态同一决策，源码注释明确）。Vue 版逐字符一致：

- off：`type=checkbox role=switch`，无 `checked`、无 `data-checked`；
- on：`checked=""` + 轨道/拇指 `data-checked="checked"`；
- 禁用：`aria-disabled="true"` + `form=""`，**从不写原生 `disabled`**；`name` 不输出。

## DOM 契约（与官方 SSR 逐字符对齐）

```html
<div class="astryx-switch-field" [data-label-position="start"] [data-label-spacing="spread"]>
  <div data-astryx-pressable data-astryx-press-holds-drag>          <!-- 行 -->
    <div>                                                          <!-- 开关盒 -->
      <input type="checkbox" role="switch" id style="--…:translate(-50%, -50%)" />
      <div aria-hidden="true" class="astryx-switch" data-size data-checked data-disabled>
        <div class="astryx-switch-thumb" data-size data-checked>…</div>
      </div>
    </div>
    <div><label for class="astryx-field-label astryx-switch-label">…</label></div>  <!-- labelPosition=end -->
  </div>
  <!-- status.message：FieldStatus（detached）；loading：thumb 内 Spinner -->
</div>
```

- `labelPosition` / `labelSpacing` 只在非默认值时反射为根 `data-*`（官方 themeProps 条件传值）；
  `labelPosition=start` 时标签节点渲染在开关之前（移动而非重建）。
- 轨道 `astryx-switch` 携带 `data-size`（始终）、`data-checked`（on）、`data-disabled`；
  拇指 `astryx-switch-thumb` 携带 `data-size` / `data-checked`。
- `aria-describedby` 顺序 = 调用方 → 描述 → 状态消息 → 禁用原因；`aria-required` 与
  `aria-invalid`（error→true / 必填无错→false，官方写法）逐项一致。
- 宽度：动态类 + 内联 `--astryx-switch-field-width`（镜像 StyleX 编译形态）。
- 触摸/按压层：轨道 `::before`（按压漆）、`::after`（颜色交叉淡化）、拇指 `::before`
  （按压漆）、`::after`（抬升阴影）与官方声明逐条一致（含 `@media (pointer: coarse)`、
  `prefers-reduced-motion`、`forced-colors` 分支与 keyframes）。

## 行为（与官方逐条对齐）

- **切换动画**：轨道 `background-color` `--duration-fast` + `--ease-standard`；拇指
  `transform, width, height` 同曲线；Reduce Motion 下时长归零。
- **触摸/笔/鼠标手势（`useSwitchTouch` 已移植）**：本地 `useSwitchTouch.ts`
  逐行移植官方 `SwitchTouchController`（几何/拖动/flip/释放提交/弹簧回弹），并带
  最小 pointer-events press tracker（ControlEvent 序列、10px slop、滚动容器内
  150ms 高亮延迟、指针离开 70px 扩展边界的 enter/exit、contextmenu 抑制、
  共享 click guard + 300ms 浏览器 click 等待）：
  - 按住抬升：拇指绕中心放大到四周间隙的一半（`liftScale` 封顶），抬升阴影
    `::after` 淡入；释放后按 `settleTime = max(release, lift + 235ms)` 回弹。
  - 拖拽跟手：每次移动把拇指目标重定向到手指位置并 step flip；越界 rubber band
    （c=0.55，dimension 随轨道高度缩放、不超过抬升后剩余间隙），抓取飞行中的拇指
    先反 banded，不跳。
  - flip 阈值：手指自落点朝另一端走过 `trackWidth − thumbWidth` 才 flip，回到落点
    以内翻回；翻转至少一次 → 释放提交翻转侧；未翻转 → 提交当前值的另一侧（滑出
    后抬起同样切换，与 UISwitch 一致）。
  - 颜色淡化驱动：轨道 `::after` 用「另一状态填充色」`--_switch-fade-fill` 交叉淡化
    （wellOn 0.68s / wellOff 0.40s 弹簧），值变化时对调填充与不透明度补数；按住
    期间轨道自填充保持在上一值直到淡化落定。
  - 手势与浏览器 click 的关系：轻点/按住/短拖交给浏览器自己的 click；手指按住没有
    click 时 300ms 后自己点 input；翻转过的拖拽立即点 input 并用 click guard 吞掉
    迟到的浏览器 click；鼠标/笔在边界外释放不切换（WCAG 2.5.2）。
  - fine pointer（鼠标/触控板）保留自身外观：同一套 tracking/flip/release 决定值，
    无动画器，拇指由 CSS 过渡移动。
- loading / `changeAction` pending：`aria-busy`、thumb 内 Spinner、`pointer-events:none`、
  取消拖拽（官方 inputBusy / switchWrapperInteractive 条件），并在 busy 开始时经常驻
  live region 播报 "Loading"（官方 `useAnnounce` 语义；英文 fallback）。
- 禁用时根 `onClick/onKeyDown/onKeyUp` 被撤下（官方在 `{...rest}` 后显式清空）。

## 已登记偏差

| 项 | 类型 | 原因 / 影响 |
| --- | --- | --- |
| `content: ''`（track / thumb 的伪元素） | 工具级 ⚠️ ×2 | parity-css 引号归一化差异，语义相同（空 `content`）。 |
| `width` dynamic | 工具级 ⚠️（ADR-4 已批准模式） | 官方动态值 `width` 无法在源码层解析；用 `var(--astryx-switch-field-width, auto)` 镜像。 |
| 触摸手势的**动画内核** | 已登记偏差 | **W10-A06 起改用共享 `packages/core/src/motion/animator.ts`**（目录私有 `motionEngine.ts` 已删除）：spring 解析走 `switchControl`/`springs` 的 motion role；官方把曲线采样成 WAAPI 关键帧在合成器播放，Vue 版为 rAF + 内联 `translate`/`scale`/`opacity` —— 轨迹/落点/时序一致，但走主线程。 |
| 伪元素层（轨道 `::after` 淡化、拇指 `::after` 抬升阴影） | 已登记偏差 | 官方对伪元素播 WAAPI 动画；Vue 版把不透明度写成宿主 CSS 变量（`--astryx-switch-fade-opacity` / `--astryx-switch-shadow-opacity`），首次挂载时注入两条无层回退规则消费；SFC `<style>` 未改动（parity:css 无新增 ⚠️）。 |
| gesture host / press tracker | 已登记偏差（最小等价） | 官方 `gestures/GestureHost` + `PressTracker`（约 5500 行，含 gesture arena、recognizer 竞争、selection lock、inputAge 时钟、scroll 刹车）；Vue 版为本地 pointer-events tracker：ControlEvent 序列、slop、内容延迟、扩展边界、click guard 一致；滚动容器判定按 overflow 祖先近似；长按不选中文字的 selection lock 未做。 |
| motion tempo（主题角色变速） | ✅ 已接线 | `registerSwitchTable()` 注册 `switchControl` 的 motion role，animator 对每个 spring 调用 `resolveMotion(element, spring)`：主题 `--_astryx-motion-tempo` 缩放 lift/settle/travel/well 的时长（`tracking` 是跟手固定角色不缩放）。`motion/roles.test.ts` 覆盖。 |
| Reduce Motion | 已登记偏差 | 官方交叉淡化（合成器）；Vue 版直接落到目标值。拖拽跟手仍是直接操作（与官方一致）。 |
| `FieldLabel` | **复用（无偏差）** | 官方复用 `Field/FieldLabel.tsx`；Vue 版直接使用已落地的 `components/Field` 公开 `FieldLabel`（含 `labelIcon` / `labelTooltip` 透传）。 |
| `disabledMessage` 的 Tooltip | ✅ 已接线（2026-11-25） | 复用 `components/Tooltip`：层 id 即 input `aria-describedby` 的目标（官方 `DisabledMessageTooltip` 同语义），hover/focus 挂整行；单测覆盖聚焦打开与 describedby。 |
| `labelIcon` / `labelTooltip` | **已透传 FieldLabel** | FieldLabel 自行处理 Icon 插槽 / InfoTip；其 parity 由 FieldLabel 用例覆盖，本组件 fixtures 未覆盖该分支。 |
| `useTouchHitArea` 命中带测量 | ✅ 已接线（2026-11-25） | 官方 `useIsomorphicLayoutEffect` 里直接 `watchHitArea(surface, writeHitInsets)`；Vue 版用 `useRawHitAreaWatch(surfaceEl, () => !isDisabled)`，隐藏 input 在 coarse 下按 insets 扩大（CSS 原已就位）。见 `docs/parity/composables.md` §5。 |

## 未覆盖 / 后续

- 命中带已有 jsdom 测量单测（`composables/hitArea.test.ts`）与 coarse 下隐藏 input
  扩展；真机触摸命中面积未截图覆盖（L5 只比 SSR 首帧 / fine 指针）。
- `disabledMessage` 的 Tooltip 表面、`labelIcon` / `labelTooltip` 的 fixtures 覆盖（FieldLabel 已透传）。
- 手势核心的共享化：press tracker 仍在 Switch 目录内私有（动画内核已共享化到
  `packages/core/src/motion/`）；若后续
  SegmentedControl 等也需要同一套触摸模型，再抽到共享 composable（ADR-6）。


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**修复前**：2/18 ❌

- `width-number`：官方 240×24 vs Vue 800×24 —— 官方 `dynamicStyles.width` 的「类 + CSS 变量」落点
  （`.astryx-switch-field--sized { width: var(--astryx-switch-field-width) }`）在 Vue 缺失，只写了变量。
- `status-error`：官方 800×68 vs Vue 800×64 —— 官方把 `styles.statusGap`（marginTop spacing-2）作为
  FieldStatus 的 `xstyle` 最后应用；Vue 单类规则被 FieldStatus 的 `[data-variant='attached']` 反压。

**修法**：`Switch.vue` 补 `.astryx-switch-field--sized { width: var(--astryx-switch-field-width) }`；
状态间距用 `.astryx-field-status.astryx-switch-field__status[data-variant]`(0,3,0) 表达覆盖方向。

**修复后**：18/18 ✅、最大差异率 0.000%。