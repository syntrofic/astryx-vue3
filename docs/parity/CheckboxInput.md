# CheckboxInput 一致性报告

- 官方来源：`packages/core/src/CheckboxInput/CheckboxInput.tsx`（722 行）+ `CheckboxInput.doc.mjs` + `index.ts`
- Vue 实现：`packages/core/src/components/CheckboxInput/`
- 结论：**DOM ✅ / 样式 ✅（0 ❌，3 ⚠️：2 处声明面占位 + `width` 动态值）/ 行为 ✅ / L5 交互态 ✅**
  （指示器已接入 `components/Indicator`；剩余缺口见下）
- 覆盖：fixtures 19 条；value（false/true/indeterminate）、size（md/sm）、isDisabled、
  isReadOnly、description、isLabelHidden、isOptional、isRequired、width（number/string）、
  htmlName、status（error/success）
- 验收命令与结果：
  - `node_modules/.bin/vitest run packages/core/src/components/CheckboxInput packages/core/src/components/CheckboxList` → **CheckboxInput 26 passed / CheckboxList 21 passed**
  - `node scripts/parity/parity-dom.mjs CheckboxInput` → **fixtures 19/19 ✅**
  - `node scripts/parity/parity-css.mjs CheckboxInput` → **keys 16 · ✅ 13 · ⚠️ 3 · ❌ 0 · 多余属性 0**（⚠️ 2 为声明面占位、1 为 `width` 动态值）
  - `node scripts/parity/parity-visual-states.mjs CheckboxInput` → **✅ 57 / ❌ 0 / ➖ 20（组件 1/1 通过；`active` 19/19、差异率 0.000%）**（w14 前为 ✅ 43 / ❌ 14 / ➖ 20）

## DOM 契约（与官方 SSR 逐字符对齐）

```html
<div class="astryx-checkbox-input" data-size="md">
  <div data-astryx-pressable>                         <!-- 行：ownsPress -->
    <div data-astryx-press-box>                       <!-- 复选框盒（!isDisabled） -->
      <input type="checkbox" id="…" style="--…:translate(-50%, -50%)" />
      <!-- 指示器由 components/Indicator 渲染（官方 useIndicator('checkbox')） -->
      <span aria-hidden="true" class="astryx-checkbox-indicator" data-size data-checked data-disabled>
        <svg viewBox="0 0 10 10" class="astryx-checkbox-indicator-check" data-size>…</svg>
        <span class="astryx-checkbox-indicator-dash" data-size></span>
      </span>
    </div>
    <div class="…"><label for="…" class="astryx-field-label astryx-checkbox-label">…</label></div>
  </div>
  <!-- status.message：FieldStatus（detached） -->
</div>
```

逐项要点：

- **原生 input 语义**：`type=checkbox`；选中 = 原生 `checked`；不确定态 = **客户端赋
  `el.indeterminate`**（官方同款：不写 `aria-checked`，避免与原生状态 desync）。
- **禁用**：`aria-disabled="true"` + `form=""`（脱离表单）+ `name` 不输出；**从不写原生
  `disabled`**，input 仍可聚焦、`onChange` 守卫拦下激活；禁用时行/盒的
  `data-astryx-pressable` / `data-astryx-press-box` 一并撤下。
- **只读**：`readOnly` + `aria-readonly="true"`，状态满不透明度。
- **必填/可选**：`required` + `aria-required="true"`；`aria-invalid` = error→`"true"`、
  必填无错→`"false"`（官方写法）；标签尾 ` ∙ Required` / ` ∙ Optional`。
- **aria 连线**：`for/id` 用 `useId()`；`aria-describedby` 顺序 = 调用方 → 描述 →
  状态消息 → 禁用原因（官方 `joinAriaIDs` 语义）。
- `data-*` 反射：根 `data-size`（themeProps('checkbox-input')）；indicator
  `data-size` / `data-checked` / `data-disabled`；label 稳定类 `astryx-checkbox-label`。
- **指示器接入（已落地）**：官方 `const CheckboxControl = useIndicator('checkbox')` 渲染
  `<CheckboxControl state size isDisabled>{isBusy ? <Spinner/> : null}</CheckboxControl>`；
  Vue 版逐条同款 —— 指示器 DOM/样式/hover 染色全部归 `components/Indicator`
  （CheckboxIndicator.vue），本目录不再内联 `.astryx-checkbox-indicator*` 标记与样式
  （删除 ~139 行样式 + ~26 行 DOM）。宿主保留：`__indicator-slot` 容器、焦点环
  （`useIndicatorFocusRing` 等价物）、按压层。
- 宽度：官方 `dynamicWidthStyles.width` 编译为「动态类 + 内联 `--x-width`」，Vue 版同形态
  （内联 `--astryx-checkbox-input-width`，归一化忽略变量名）。

## 已登记偏差

| 项 | 类型 | 原因 / 影响 |
| --- | --- | --- |
| `content: ''` vs 官方 `""`（indicatorPressOverlay） | 工具级 ⚠️ | parity-css 对官方值做引号归一化（`""`→`''`），但不归一化我们的原始声明文本；两侧语义完全相同（空 `content` 伪元素）。无视觉差异。 |
| `width` dynamic | 工具级 ⚠️（ADR-4 已批准模式） | 官方动态值 `width` 无法在源码层解析；我们用 `var(--astryx-checkbox-input-width, auto)` 镜像 StyleX 编译形态。 |
| `FieldLabel` | **复用（无偏差）** | 官方复用 `Field/FieldLabel.tsx`；Vue 版直接使用已落地的 `components/Field` 公开 `FieldLabel`（标签/描述/required 标记/隐藏全部由其承担，`FieldLabel` 自身 parity ✅）。 |
| `Indicator` 接入 | **复用（无偏差）** | 官方 `useIndicator('checkbox')` → Vue 版同款（默认解析到 `Indicator/CheckboxIndicator.vue`）。DOM/`data-*`/样式/hover 染色逐项一致（parity:dom 19/19）；`defineTheme({indicators})` 的替换能力随 Indicator 注册表接线，主题引擎补齐 `indicators` 字段后自动生效（见 Indicator parity 文档）。 |
| `indicatorScope` hover 通道 | Vue 映射（客户端补标记） | 官方宿主把 StyleX marker 类打在行上；Vue 版 marker 是私有 data 属性 `data-astryx-indicator-scope`，写进 SSR 会让 16 条 enabled fixtures 全部报「多一个属性」❌（已实测），因此挂载后客户端补标记：SSR DOM 与官方一致，hover 染色仍由 indicator 的 CSS 驱动。 |
| 触摸按压/命中带 | 共享控制器和盒保持已接线 | fine 鼠标与笔、触摸都绘制到最近拥有控件盒的表面。盒保持使用选择锁、长按认领、浏览器点击等待与防重。 |
| `disabledMessage` 的 Tooltip | ✅ 已接线（2026-11-25） | 复用 `components/Tooltip`：SSR/水合首帧由 VisuallyHidden 承载原因 id（官方 `isHydrating` 分支），水合后由 Tooltip 内容 span 承载；hover/focus 挂整行（`focusTrigger='always'`）。单测覆盖打开态与 describedby；fixtures 未覆盖交互分支。 |
| 字段图标 | 接入 FieldLabel | 由共享组件解析并渲染。 |
| `onChange` 双通道 | Vue 机制 | `emit('change', checked, e)` 会调用 vnode props 的 `onChange`（官方同名 prop），因此不再单独调用 `props.onChange`（否则触发两次）。 |

## 未覆盖 / 后续

- 禁用提示打开态和字段图标待浏览器核验。
- 触摸命中带已有 `composables/hitArea.test.ts` 的 jsdom 测量/竞争单测与 coarse 下
  `::after` 带；真机触摸面积与 WebKit 邻近点击未截图覆盖。
- 主题 `indicators` 替换的运行时验证（Vue 主题引擎尚未携带 `indicators` 字段，见 Indicator parity 文档；消费方已走注册表 seam）。
- 长按选择锁及浏览器点击回落已接入，iOS 和 Chromium 的真实触摸行为尚待运行验证。

## L5 交互态修复记录（G29，2026-11-25，w14-press）

| 项 | 内容 |
| --- | --- |
| 根因 | 官方 fine 指针按下时，press box 表面（拥有 `data-astryx-press-box` → `paintsFinePointerPress` 为真）的鼠标主键按压**由共享控制器写 `data-astryx-press`**；Vue 的 `composables/pressFeedback` 只在 coarse 主指针下写该属性，且本组件 CSS 缺官方三层漆的变量声明 → 按住时 indicator 上少一层 `linear-gradient(pressed)`。 |
| 修法 | `CheckboxInput.vue` 组件内最小实现（不改共享控制器、无新依赖）：行监听 `pointerdown`，在「fine 主指针 + `isPrimaryClick` + 最近 pressable 就是本行」时写 `data-astryx-press="on"`；window 捕获 `pointerup`/`pointercancel`/`dragstart`/可见性变化结束（`fading` + `--duration-exit` 淡出，Reduce Motion 立即移除）。CSS 补：`interactionOverlayStyles.pressedAlpha`（`--astryx-press-alpha` 强度 + 释放动画）、`indicatorPressPaintStyles.handDown`（把 `--_press-paint-image` 交给盒 `::after`、`:active` 纯色让位）、`activeFill`（控制器未绘制时 `:active` 纯色回退；coarse 丢弃）、`image`（`::after` 读 `--_press-paint-image`）。 |
| 前后数字 | `parity-visual-states CheckboxInput`：**✅ 43 / ❌ 14 / ➖ 20 → ✅ 57 / ❌ 0 / ➖ 20**；`active` 从 14 ❌ 变为 **19/19 ✅、差异率 0.000%**（修复前 0.135%–9.479%，maxΔ≈26 软差异）。 |
| 测试 | 新增 4 例：主键按下写 `on`/释放 `fading`、非主键不画、禁用与 `rowPressSurface` 不画、只读仍画（官方 `ownsPress` 含只读）。CheckboxInput 26 passed / CheckboxList 21 passed。 |
| 本轮更新 | G29 组件内监听已并入共享控制器。CheckboxList 的表面由外层行拥有；RadioListItem 使用同一盒保持规则。Switch 本轮未改。 |

## 键盘行为对照结论

- 原生 checkbox：Space 切换（浏览器行为）；本组件不拦截键盘事件，`onClick`/键盘
  监听按官方顺序透传到 input（禁用时除 focus/blur 外的 `on*` 全部撤下）。
- `changeAction` pending 期间阻塞激活（官方 `isBusy` 守卫），并恢复原生 indeterminate。

## props API 差异（审计残留说明）

- **`rowPressSurface` prop 移除**：官方无此公开 prop——行按压归属经内部
  `CheckboxRowPressContext`（`createLayerScopedContext`）传递。本地还原同款：
  新增 `CheckboxRowPressContext.ts`（复用 `Layer/layerScopedContext`），
  `CheckboxInput.vue` `inject`（默认 `false`），`CheckboxListItem` 在 setup 中
  `provide(rowOwnsPress)`。Vue 的 provide/inject 只及声明在 `CheckboxListItem`
  模板内的子树——行插槽内容属于消费方实例树，天然不会误取该值，与官方
  Provider 仅包裹 checkbox 的作用域语义一致。
