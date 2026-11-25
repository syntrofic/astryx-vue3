# SelectableCard 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的 `packages/core/src/SelectableCard/SelectableCard.tsx`
  （615 行）+ `selectableCardInput.ts`（34 行）+ `SelectableCard.doc.mjs` + `index.ts`；
  行为源自 `src/hooks/useClickableContainer.ts`、`src/utils/{focusOutline.stylex,interactionOverlay,disabledInteraction}.ts`
- Vue 实现：`packages/core/src/components/SelectableCard/`
  （`SelectableCard.vue` / `SelectableCard.types.ts` / `SelectableCard.fixtures.ts` /
  `SelectableCard.test.ts` / `selectableContainer.ts` / `selectableCardInput.ts` /
  `pressOverlay.css` / `index.ts` / `README.md`）
- **结论：DOM ✅ / 样式 ✅（1 条 ⚠️ 已解释：`content` 引号归一化差异）/ 行为 ✅**
- 覆盖：fixtures **39** 条；选中/未选中两个状态、13 个 variant × 两态（选中环色全分支）、
  禁用 × 两态、3 个 elevation、显式 padding、sizing、调用方 class/data-*、嵌套交互元素。
  组件单测 24 例（SSR 状态 + 切换事件 + 键盘 + 组内 radio + 浮层捕获 + attrs + 样式契约）。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs SelectableCard
#   SelectableCard（39 fixtures）→ fixtures ✅ 39 / ❌ 0

node scripts/parity/parity-css.mjs SelectableCard
#   keys 16 · ✅ 15 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/SelectableCard
#   24 passed
```

L3 数据源：`docs/specs/css/SelectableCard.json`；共享模块（`theme.json`、`utils.json`）
声明属性计入「允许的额外属性」（focus ring / interactionOverlay）。

## style key 明细（16 个）

| style key | 声明数 | 结果 |
| --- | --- | --- |
| `interactive`（ring 颜色变量 / position / cursor / transition） | 11 | ✅ |
| `overlay`（`::after` + `--_press-overlay` 各状态臂 + border-radius inherit） | 19 | ⚠️ 见下 |
| `disabled`（cursor default / opacity 0.5） | 2 | ✅ |
| `srOnly`（视觉隐藏 input） | 9 | ✅ |
| `selected`（accent 边框 + `--_card-ring`） | 2 | ✅ |
| `selectedBlue` / `selectedCyan` / `selectedGray` / `selectedGreen` / `selectedOrange` / `selectedPink` / `selectedPurple` / `selectedRed` / `selectedTeal` / `selectedYellow` | 各 2 | ✅ ×10 |
| `selectedUnknown`（`--selectable-card-ring-color` 主题杠杆） | 1 | ✅ |

### ⚠️ 明细：`overlay` 的 `content`

同 ClickableCard：官方 spec 值 `content: ""` 被工具归一化为空串，我们的声明取原始文本 `''`，
报「值不一致」。CSS 语义相同，属**工具归一化差异**（建议同 ClickableCard 报告中的工具修复）。

## 已登记偏差

1. **`onChange` → 事件**：官方 `onChange(isSelected)` 受控回调按 ADR-5 映射为
   `emit('change', isSelected)`，并额外提供 `update:isSelected`（支持 `v-model:is-selected`）。
   React 迁移写法 `:onChange` 在 Vue 中同样可用（声明 emits 后即事件监听属性）。
   载荷/调用时机与官方一致。
2. **`useClickableContainer` 组件内副本**（`selectableContainer.ts`）：共享 `composables/useClickableContainer.ts` 已落地；副本待切换（G15 代码复用债，无行为差异）。
   `isLayerSurface` 以 `data-astryx-layer-root` 近似（同 ClickableCard）。
3. **`pressOverlay.css` 独立文件**：理由同 ClickableCard（`animation-name` 不在工具声明集）。
4. **`content: ''` 的 ⚠️**：工具归一化差异（见上）。
5. **选中环用属性选择器而非运行时 switch**：官方 `selectedStyleForVariant(variant)` 在运行时
   选 StyleX 类；Vue 版用 `[data-selected='true'][data-variant='…']` 选择器（`data-selected`
   本就是官方反射契约），并用 `.astryx-card.astryx-selectable-card`（0,3,0/0,4,0）压过 Card 的
   `[data-variant='default']` 边框规则，不依赖样式表加载顺序。`selectedUnknown` 的
   `--selectable-card-ring-color` 杠杆逐字符保留。
6. **组内 radio 上下文**：官方 React context（`internal/selectable-card`）→ Vue
   `provide`/`inject`（`selectableCardInput.ts`，内部、不从 index 导出，保持官方公开导出集合）。
   当前包内无 SelectableCardGroup（Lab 未移植）→ 无 provider 时渲染 checkbox（官方同）。
7. **内部类**：`astryx-selectable-card--disabled` / `__sr-only`（归一化忽略）；稳定契约是
   `astryx-card` + `astryx-selectable-card` + `data-variant` / `data-elevation` /
   `data-selected` / `data-astryx-pressable`（逐字符一致，39 条 fixtures 验证）。
8. **`xstyle` 语义**：ADR-5 全局偏差；**`ref`**：`defineExpose({el})`。

## 未覆盖 / 后续

- **组内 radio 完整行为**：官方 Lab `SelectableCardGroup` 未移植；注入接口、radio 分支、
  只选中不取消的逻辑已实现并单测。组件提供方待 Lab 批次。
- **L5 视觉**：选中环与海拔阴影叠加、真实浏览器中的过渡曲线与触摸按压释放动画。
- **`onClickCapture` 兼容路径**：官方注释说明这是「到下一个 minor 为止」的兼容路径
  （浮层根在冒泡前停止点击）。单测用 `stopPropagation` 模拟真实 Layer；不 stopPropagation 的
  自定义浮层会出现消费方 `onClick` 双调用（捕获 + 冒泡），与官方注释场景一致。
- **AT / 键盘**：checkbox/radio 的朗读与 Space 原生切换需真实浏览器；单测覆盖处理器层
  （Space 不重复接线、Enter 额外切换、IME composing 忽略、禁用时吞键）。

## 备注（供 Lead / 工具链）

- 与 ClickableCard 同源的 `content` ⚠️ 与组件内 hook 副本策略一致，建议工具与共享 composables
  各修一处后统一迁移。
- fixtures 的 `onChange` 无法 JSON 序列化 → 受控回调由单测覆盖；fixtures 中 `isSelected`
  通过 props 直接受控（不需要父组件状态即可 SSR）。
