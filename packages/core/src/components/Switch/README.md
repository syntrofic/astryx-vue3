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
| `labelIcon` / `labelTooltip` | 同名 | 交给 FieldLabel 渲染 |
| `disabledMessage` | 同名 | 禁用时显示 Tooltip，并连接 `aria-describedby` |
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
