# Switch

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / Switch · 官方源码 `Switch`（2657 行）

A toggle control for on/off states that take effect immediately. Supports labels, descriptions, loading states, and validation. Use it for settings or preferences that apply instantly. For changes requiring a form submission, use a checkbox instead. Under a finger it moves like the iOS switch on every touch screen: a press lifts the thumb, a drag across flips it, lifting the finger commits, and a tap toggles through the browser’s click. The thumb keeps its circle and size on every device, and under a coarse pointer the invisible hit area grows toward 44 × 44 px, stopping halfway to any neighbouring control so a tap goes to the nearer one. With reduced motion on, a change cross-fades on a touch screen and is immediate with a mouse.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `ref` | `React.Ref<HTMLInputElement>` |  | `` | Ref forwarded to the underlying <input> element. |
| `label` | `string` | ✅ | `` | Label text for the switch (always rendered for accessibility). |
| `value` | `boolean` | ✅ | `` | Whether the switch is on or off. |
| `onChange` | `(checked: boolean, e: ChangeEvent<HTMLInputElement>) => void` |  | `` | Callback fired when the switch state changes. |
| `changeAction` | `(checked: boolean, e: ChangeEvent<HTMLInputElement>) => void \| Promise<void>` |  | `` | Async action fired after onChange. Triggers optimistic UI and shows a loading spinner until the promise resolves. |
| `isLoading` | `boolean` |  | `false` | Whether the switch is in a loading state, showing a spinner inside the thumb. |
| `isLabelHidden` | `boolean` |  | `false` | Visually hides the label while keeping it accessible to screen readers. |
| `description` | `string` |  | `` | Description text displayed below the label. |
| `isDisabled` | `boolean` |  | `false` | Whether the switch is disabled. |
| `size` | `'sm' \| 'md'` |  | `'md'` | Size variant controlling track and thumb dimensions. sm (32x20px) matches sm checkbox/radio vertical rhythm; md (40x24px, default) matches md checkbox/radio vertical rhythm. |
| `htmlName` | `string` |  | `` | The HTML name attribute for the underlying checkbox input, useful for form submissions (submits "on" when the switch is on). |
| `disabledMessage` | `string` |  | `` | Explains why the switch is disabled. With isDisabled, shows a tooltip on hover/keyboard focus and keeps the switch focusable via aria-disabled (toggling stays blocked). Use this instead of wrapping a disabled Switch in Tooltip. Disabled controls swallow the hover events an external Tooltip needs. |
| `isOptional` | `boolean` |  | `false` | Whether the field is optional. Mutually exclusive with isRequired. |
| `isRequired` | `boolean` |  | `false` | Whether the switch is required. Mutually exclusive with isOptional. |
| `status` | `{type: 'warning' \| 'error' \| 'success', message?: string}` |  | `` | Status indicator with type and message. Displays a colored message box below the switch and sets aria-invalid when type is "error". |
| `onFocus` | `(e: FocusEvent<HTMLInputElement>) => void` |  | `` | Callback fired when the switch receives focus. |
| `onBlur` | `(e: FocusEvent<HTMLInputElement>) => void` |  | `` | Callback fired when the switch loses focus. |
| `labelIcon` | `ReactNode \| IconType` |  | `` | Icon displayed before the label text; pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. |
| `labelTooltip` | `string` |  | `` | Tooltip text shown in an info icon at the end of the label. |
| `labelPosition` | `'start' \| 'end'` |  | `'end'` | Which side of the switch the label appears on. "start" places the label before the switch. |
| `labelSpacing` | `'hug' \| 'spread'` |  | `'hug'` | Spacing behavior between label and switch. "hug" places them next to each other; "spread" pushes them to opposite ends of the container (full width). |
| `width` | `SizeValue` |  | `` | Width of the field (number = pixels, string used as-is, e.g. "100%"). Sizes the whole field (label, control, and status) so they stay aligned. |

**关键词**：`switch`、`toggle`、`onoff`、`flipswitch`、`boolean`、`toggleswitch`

## Vue 用法

# Switch（开关）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Switch/)
> `src/Switch/Switch.tsx`（1194 行）、`useSwitchTouch.ts`（41KB）、`switchTouch.ts`、`switchFill.ts`、
> `switch.markers.stylex.ts`、`index.ts`、`Switch.doc.mjs`。
> 一致性报告：[docs/parity/Switch.md](../../../../../docs/parity/Switch.md)。

布尔开关：`<input type="checkbox" role="switch">` + 装饰性轨道/拇指 + 标签/描述/状态。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Switch.vue` | SFC：官方 SSR 同构 DOM + `@layer astryx-base` 样式（31 个 style key 逐条移植）+ 触摸接线 |
| `Switch.types.ts` | `SwitchProps` / `SwitchLabelPosition` / `SwitchLabelSpacing` / `SwitchStatus` |
| `Switch.fixtures.ts` | parity:dom 输入，18 条 |
| `Switch.test.ts` | 16 用例：SSR / role=switch / 变体 / 禁用 / loading / changeAction / v-model |
| `Switch.touch.test.ts` | 13 用例：纯几何/rubber band/flip/提交/落定时刻 + jsdom PointerEvent 的控制器与组件接线 |
| `switchTouch.ts` | 官方 `switchTouch.ts` 逐行移植：拇指几何、拖拽目标、flip 规则、释放提交、`settleTime`、rubber band |
| `switchFill.ts` | 官方 `switchFill.ts` 逐行移植：读取轨道「另一状态」的填充色（交叉淡化） |
| `useSwitchTouch.ts` | 官方 `useSwitchTouch.ts` 的 Vue 版：`SwitchTouchController` + press tracker + click guard + composable |
| — | 动画内核已共享化：`packages/core/src/motion/`（官方 `motion/` 子集；目录私有的 `motionEngine.ts` 在 W10-A06 删除） |
| `index.ts` / `README.md` | 导出集合与本文档 |

## 默认值（与官方逐条一致）

`isLabelHidden=false`、`isLoading=false`、`isDisabled=false`、`isOptional=false`、`isRequired=false`、
`labelPosition='end'`、`labelSpacing='hug'`、`size='md'`；`value` 官方必填（Vue 省略时非受控）。

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `label` / `description` | 同名 | `<label for>` 关联 input；描述走 `aria-describedby` |
| `value: boolean` | `value`（+ `defaultValue`） | 受控；省略 `value` 时非受控（Vue 增补） |
| `onChange(checked, e)` | `onChange` prop + `change` 事件 | `emit('change', checked, e)`；Vue emit 调用 vnode props 的 `onChange` |
| — | `update:value` | `v-model:value` |
| `labelPosition` / `labelSpacing` | 同名 | 非默认值才反射 `data-label-position` / `data-label-spacing` |
| `isDisabled` / `isRequired` / `isOptional` | 同名 | 禁用用 `aria-disabled` + `form=""` |
| `htmlName` / `status` / `width` / `size` | 同名 | `status.message` → `FieldStatus`（detached） |
| `onFocus` / `onBlur` | 同名 prop | 同时支持 attrs `@focus` / `@blur` |
| `changeAction(checked, e)` | 同名 | pending → `aria-busy` + Spinner + 播报 "Loading" |
| `labelIcon` / `labelTooltip` | 接受，未渲染 | 依赖 Icon 插槽 / InfoTip+Tooltip（子系统均已移植，本组件尚未接线，见 parity） |
| `disabledMessage` | 同名 | 仅 `aria-describedby` 连线（`Tooltip` 已移植，本组件尚未接线） |
| `xstyle` / `className` / `style` | 同名 | 根元素 |
| 其它原生 props / 事件 | attrs 透传 | 落在**根元素**（官方 `{...rest}` 位置）；禁用时 onClick/onKeyDown/onKeyUp 撤下 |
| `ref` | `el` / `track` / `focus` / `blur` | 官方 ref 转发到 `<input>` |

## DOM 契约

```html
<div class="astryx-switch-field" data-label-position data-label-spacing>
  <div data-astryx-pressable data-astryx-press-holds-drag>
    <div>
      <input type="checkbox" role="switch" id style="--…:translate(-50%, -50%)" />
      <div aria-hidden="true" class="astryx-switch" data-size data-checked data-disabled>
        <div class="astryx-switch-thumb" data-size data-checked>…</div>
      </div>
    </div>
    <div><label for class="astryx-field-label astryx-switch-label">…</label></div>
  </div>
</div>
```

- **不写 `aria-checked`**：官方用原生 `checked` + `role="switch"`（见 parity 文档的对照结论）。
- 禁用：`aria-disabled="true"` + `form=""`、不输出 `name`；on/off 填充与拇指尺寸由
  `data-checked` + `data-size` 驱动（theme target：`switch` / `switch-thumb`）。
- 按压/淡化四层（轨道 `::before`/`::after`、拇指 `::before`/`::after`）逐条照抄官方声明，
  含 coarse pointer / reduce motion / forced-colors 分支。
- 宽度：动态类 + 内联 `--astryx-switch-field-width`。

## 触摸/手势内核（`useSwitchTouch`，已移植）

- **按住抬升**：拇指绕中心放大到四周间隙的一半（`liftScale` 封顶），抬升阴影
  （拇指 `::after`）淡入；释放回弹不早于抬升后 235ms（`settleTime`）。
- **拖拽跟手**：每次 pointer 事件把拇指目标重定向到手指位置并 step flip；
  越界用 UIScrollView rubber band（c=0.55，维度随轨道高度缩放），抓取飞行中的
  拇指先反 banded 不跳。
- **flip 阈值**：手指自落点朝另一端走过 `trackWidth − thumbWidth` 才 flip；
  翻回落点以内显示原侧。释放提交翻转侧；未翻转提交当前值的另一侧。
- **颜色淡化驱动**：轨道自填充保留，`::after` 淡化层用另一状态填充色
  （`--_switch-fade-fill`）交叉淡化（wellOn 0.68s / wellOff 0.40s 弹簧），
  值变化时对调填充与不透明度补数，按住期间保持上一填充直到淡化落定。
- **click 语义**：轻点/按住/短拖交给浏览器 click；手指按住无 click 时 300ms 后
  自己点 input；翻转过的拖拽立即点 input 并用共享 click guard 吞掉迟到 click；
  鼠标/笔在 tracking 边界外释放不切换（WCAG 2.5.2）。
- **fine pointer**：同一套 tracking/flip/release 决定值，无动画器，拇指由 CSS
  过渡移动。
- 测试：`Switch.touch.test.ts` 纯函数 + jsdom PointerEvent（coarse pointer
  用 `matchMedia` 桩）驱动控制器和真实组件。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 替换时机 |
| --- | --- | --- |
| 动画内核主线程（rAF）而非合成器 WAAPI | 已登记偏差 | 轨迹/落点一致；心跳级性能以后再优化 |
| 伪元素层用宿主 CSS 变量 + 运行时注入回退规则 | 已登记偏差 | SFC 样式未改（parity:css 不新增 ⚠️）；官方为伪元素 WAAPI |
| gesture host / press tracker 最小等价 | 已登记偏差 | 官方 gesture arena、recognizer 竞争、selection lock、inputAge/scroll 刹车未移植；scroll 容器判定按 overflow 祖先近似 |
| motion tempo（主题角色变速） | ✅ W10-A06 接线 | `registerSwitchTable()` 注册 `switchControl` 的 motion role；共享 animator 用 `resolveMotion(element, spring)` 按主题 `--_astryx-motion-tempo` 缩放，`tracking`（跟手）保持实测不缩放 |
| Reduce Motion | 已登记偏差 | 直接落值（官方交叉淡化）；拖拽直接操作保留 |
| `useTouchHitArea` 命中带 insets 测量 | TEMP-PENDING | 规则已就位，insets 恒 0（未测量） |
| `FieldLabel` | 复用（无偏差） | 使用 `components/Field` 的公开 `FieldLabel`（含 labelIcon/labelTooltip 透传） |
| `disabledMessage` Tooltip | ✅ 已接线（2026-11-25） | 层 id 即 input `aria-describedby` 目标；hover/focus 挂整行 |
| `labelIcon` / `labelTooltip` | 已透传 FieldLabel（fixtures 未覆盖） | 由 FieldLabel 的 Icon/InfoTip 面承担 |
| `content: ''` ⚠️ ×2 / `width` ⚠️ | 工具级 | 见 parity 文档 |

## 示例

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {Switch} from '@syntrofic/core/Switch';

const enabled = ref(false);
const dense = ref(true);
</script>

<template>
  <Switch label="Enable notifications" :value="enabled" @update:value="enabled = $event" />
  <Switch label="Dark mode" description="Switch to a darker color scheme" :value="dense" />
  <Switch label="Compact" :value="false" size="sm" label-position="start" />
  <Switch label="Spread" :value="false" label-spacing="spread" />
  <Switch label="Managed" :value="false" is-disabled disabled-message="Turned off org-wide" />
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Switch       # 29 passed
node scripts/parity/parity-dom.mjs Switch                              # fixtures 18/18 ✅
node scripts/parity/parity-css.mjs Switch                              # keys 31 · ✅ 29 · ⚠️ 2 · ❌ 0
```

## 一致性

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

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。