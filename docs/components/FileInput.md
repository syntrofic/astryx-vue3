# File Input

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / FileInput · 官方源码 `FileInput`（1063 行）

FileInput provides file upload with optional drag-and-drop support. Use it for single or multiple file selection with built-in validation for file type, size, and count. Pair with validation status for upload feedback.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Accessible label for the file input. |
| `value` | `File \| File[] \| null` | ✅ | `` | Currently selected file(s). Controlled component. |
| `onChange` | `(files: File \| File[] \| null) => void` | ✅ | `` | Callback fired when files are selected or removed. |
| `changeAction` | `(files: File \| File[] \| null) => Promise<void>` |  | `` | Async change action (React 19 transitions pattern). Use for immediate upload on file selection. |
| `accept` | `string` |  | `` | Accepted file types. Uses the HTML accept attribute format (e.g. "image/*", ".pdf,.doc"). |
| `isMultiple` | `boolean` |  | `false` | Whether multiple files can be selected. When true, value and onChange use File[] instead of File. |
| `maxSize` | `number` |  | `` | Maximum file size in bytes. Files exceeding this are rejected with an error status. |
| `maxFiles` | `number` |  | `` | Maximum number of files (only applies when isMultiple is true). |
| `isLabelHidden` | `boolean` |  | `false` | Visually hides the label while keeping it accessible to screen readers. |
| `description` | `string` |  | `` | Description text displayed between the label and input. |
| `isOptional` | `boolean` |  | `false` | Displays an "Optional" indicator next to the label. Mutually exclusive with isRequired. |
| `isRequired` | `boolean` |  | `false` | Displays a "Required" indicator next to the label and adds a screen-reader-only "Required" description to the trigger (assistive tech does not reliably announce aria-required on the trigger). Mutually exclusive with isOptional. |
| `isDisabled` | `boolean` |  | `false` | Disables the input, preventing interaction and dimming the element. |
| `disabledMessage` | `string` |  | `` | Explains why the input is disabled. With isDisabled, shows a tooltip on hover/keyboard focus and keeps the trigger focusable via aria-disabled (opening the file picker stays blocked). Use this instead of wrapping a disabled FileInput in Tooltip; disabled controls swallow the hover events an external Tooltip needs. |
| `isLoading` | `boolean` |  | `false` | Puts the input in a loading state, showing a spinner and setting aria-busy. |
| `placeholder` | `string` |  | `"Choose file" or "Choose files"` | Placeholder text shown when no file is selected. |
| `mode` | `'input' \| 'dropzone'` |  | `'input'` | Visual mode. 'input' is a compact inline style; 'dropzone' is a larger area with drag-and-drop support. |
| `status` | `{type: 'error' \| 'warning' \| 'success', message?: string}` |  | `` | Validation status: applies a colored border. If message is provided, displays a floating message below the input. Error type also sets aria-invalid. |
| `statusVariant` | `'attached' \| 'detached' \| 'tooltip'` |  | `'attached' in input mode; 'detached' in dropzone mode` | How the status message is placed relative to the input. attached overlaps directly below the input (bordered treatment); detached floats below as a separate element with spacing; tooltip hides the message box and surfaces it in a tooltip on the status icon. Dropzone mode does not support attached, so a dropzone defaults to detached; an explicit attached keeps its released rendering until the next minor release, which resolves it to detached. |
| `labelTooltip` | `string` |  | `` | Tooltip text displayed in an info icon at the end of the label. |
| `width` | `SizeValue` |  | `` | Width of the field (number = pixels, string used as-is, e.g. "100%"). Sizes the whole field (label, control, and status) so they stay aligned. |
| `containerXstyle` | `StyleXStyles` |  | `` | StyleX styles for the field container (label, control, and status together). No effect inside InputGroup (style the InputGroup instead) or in a `horizontal-labels` FormLayout. Root `xstyle`, `className`, and `style` are not accepted. |
| `containerClassName` | `string` |  | `` | Class name for the field container. Same targeting as `containerXstyle`. |
| `containerStyle` | `CSSProperties` |  | `` | Inline styles for the field container. Same targeting as `containerXstyle`. |
| `controlXstyle` | `StyleXStyles` |  | `` | StyleX styles for the visual control box: the element that paints the border and background and holds icons and end controls. Never the native input. |
| `controlClassName` | `string` |  | `` | Class name for the visual control box. |
| `controlStyle` | `CSSProperties` |  | `` | Inline styles for the visual control box. |

**关键词**：`fileinput`、`file`、`upload`、`drag`、`drop`、`dropzone`、`attachment`、`browse`

## Vue 用法

# FileInput — Vue 3 移植

## 官方来源

- `.reference/node_modules/@astryxdesign/core/src/FileInput/FileInput.tsx`（1046 行）
- `.../FileInput/index.ts`、`FileInput.doc.mjs`
- 依赖的官方内部模块：`Field`（`useFieldInputStyling` / `useResolvedRequired` / `FieldStatus`）、
  `Icon`、`Spinner`、`VisuallyHidden`、`Field/InputClearButton.tsx`（本地等价物）、
  `hooks/useAnnounce`、`hooks/useBusyAnnouncement`、`hooks/useInputStatusIcon`、
  `hooks/useClickableContainer`、`Tooltip`、i18n 英文目录。

官方版本：`@astryxdesign/core@0.7.17`。

## 文件

| 文件 | 说明 |
| --- | --- |
| `FileInput.vue` | 主实现：Field 外壳 + 可视控制盒 + 隐藏 button/input + 内容分支 + 拖拽 |
| `FileInput.types.ts` | `FileInputProps` / `FileInputStatus` / `FileInputStatusType` / `FileInputMode` |
| `FileInput.fixtures.ts` | parity fixtures（32 条） |
| `FileInput.test.ts` | vitest（SSR + 枚举 + 交互 + 受控/busy/拖拽/校验，28 用例） |
| `FileInput.format.ts（i18n 已迁共享层）` | 官方英文目录兜底 + `formatFileSize` / `formatList` |
| `FileInput.parts.ts` | `validateFiles` / `useClickableContainer` / `useBusyAnnouncement` 等纯逻辑 |
| `FileInputClearButton.vue` | 清除按钮（官方 `InputClearButton` 的本地等价物） |
| `FileInputSurface.vue` | Field 盒分支（`hasFieldBox`，与 TextInputSurface 同构） |
| `index.ts` | 组件与类型导出 |

## API 映射

| 官方 | Vue 3 |
| --- | --- |
| `value: File \| File[] \| null` + `onChange(files)` | `value` prop + `update:value` / `change` 事件（`v-model:value`）；同时接受官方回调 prop `onChange` |
| `changeAction(files): Promise<void>` | 同名 prop（busy 期间显示 Spinner / `aria-busy`） |
| `accept` / `isMultiple` / `maxSize` / `maxFiles` | 同名同类型 |
| `isDisabled` / `disabledMessage` / `isRequired` / `isOptional` / `isLoading` | 同名同类型 |
| `status` / `statusVariant` | 同名（`statusVariant` 默认 input=attached、dropzone=detached） |
| `description` / `placeholder` / `mode` / `width` / `labelTooltip` | 同名同类型 |
| `containerXstyle/ClassName/Style`、`controlXstyle/ClassName/Style` | 同名（Field 盒 / 控件盒） |
| `xstyle` | ❌ 官方 `FileInputProps` 已移除根样式；Vue 版同样不支持（走 `control*`） |
| `ref` | `defineExpose({el, focus, blur, click})`，`el` 为原生 `<input type="file">` |

## DOM / 语义契约

```html
<div class="astryx-field">                       <!-- Field 外壳（label/description/status） -->
  <label for="…" class="astryx-field-label">Resume</label>
  <div class="astryx-field__input-status">
    <div class="astryx-file-input …" data-mode="input">   <!-- 可视控制盒 -->
      <span class="…visually-hidden…"><button type="button" tabindex="0"
            aria-label="Resume" aria-describedby="…" /></span>
      <input id="…" type="file" accept="…" multiple=""
             aria-hidden="true" tabindex="-1" class="…hidden-input…" />
      <span class="astryx-file-input-icon" data-mode="input" …>上传图标</span>
      <span>Choose file</span>
      <button class="astryx-input-clear-button" aria-label="Clear Resume">✕</button>
    </div>
    <span id="…">Required</span>                  <!-- isRequired 时的 SR 必填说明 -->
  </div>
  <div class="astryx-field-status" data-type="error">…</div>
</div>
```

- 原生 `<input type="file">` 保留全部语义：`accept` / `multiple` / `form`（禁用时 `form=""`
  脱离表单）/ `files` + `change` 事件；`aria-hidden="true"` + `tabindex="-1"`（官方设计）。
- 可访问控件是视觉隐藏的 `<button>`：`aria-label`（有文件时 `"{label}, {fileNames}"`）、
  `aria-disabled`（禁用/忙碌但仍可 Tab）、`aria-busy`、`aria-invalid`、
  `aria-describedby`（description + status message + required + 调用方 aria）。
- 稳定主题面：`.astryx-file-input` + `data-mode` / `data-status`；上传图标
  `.astryx-file-input-icon` + `data-mode`；状态图标 `.astryx-input-status-icon`；
  清除按钮 `.astryx-input-clear-button` / `.astryx-input-clear-icon`（官方共享 target）。
- dropzone：`dragenter/dragover` 高亮、`dragleave` 只在真正离开容器时取消（`relatedTarget`
  判定）、`drop` 选择文件；禁用时 `dropEffect='none'` 并阻止选择。
- 校验：`accept` → `maxSize` → `maxFiles`，错误按 `Intl.ListFormat`（narrow conjunction）
  合并为一条 error status；成功选择礼貌播报一次（busy 期间不重复播报 Loading）。

## 事件

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `update:value` | `File \| File[] \| null` | 选择/清除（`v-model:value`） |
| `change` | `File \| File[] \| null` | 同官方 `onChange(files)`；声明 `onChange` prop 亦可 |
| `changeAction` | prop | 异步动作；promise 未结束期间 busy |

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

见 `docs/parity/FileInput.md`。摘要：

1. `statusVariant='tooltip'`：已接线（w16）——可聚焦状态按钮 + `Tooltip` sibling 可见浮层。
   `aria-describedby` 挂在按钮上；该分支不进入 parity fixtures（Layer 的悬空 id 无法归一化）。
2. `disabledMessage` tooltip 用 Tooltip sibling 模式：`aria-describedby` 落在可见容器而非
   视觉隐藏 trigger（官方落在 trigger）。
3. i18n：i18n 子系统**已移植**（`src/i18n` + `InternationalizationProvider`），本组件尚未接线；
   文案为官方英文目录兜底，`Intl.ListFormat` locale 固定 `en`。
4. 触摸命中带（`ButtonHitArea`）与 iOS 滚动修正只在清除按钮焦点恢复里做了 `preventScroll`。

## 示例

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {FileInput} from '@syntrofic/core/FileInput';

const file = ref<File | null>(null);
</script>

<template>
  <FileInput
    label="Resume"
    :value="file"
    accept=".pdf,.doc"
    :max-size="1024 * 1024"
    description="PDF or Word, up to 1 MB"
    @update:value="file = $event as File | null" />
</template>
```

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/FileInput
node scripts/parity/parity-dom.mjs FileInput
node scripts/parity/parity-css.mjs FileInput
```

## 一致性

# FileInput 一致性报告

- 官方来源：`packages/core/src/FileInput/FileInput.tsx`（1046 行）+ `index.ts` + `FileInput.doc.mjs`
- Vue 实现：`packages/core/src/components/FileInput/`
- 结论：**DOM ✅（32 fixtures）/ 样式 ✅（keys 16 · ✅ 14 · ⚠️ 2 已解释）/ 行为 ✅（单测 28 用例）**
- 覆盖：`FileInput.fixtures.ts` 32 条 —— 默认 / accept / multiple / placeholder（单/多）/
  disabled / required / optional / required+optional / description / labelHidden+description /
  status error/warning/success / 无 message error / status detached / status+description+required /
  loading / 已选文件（disabled、multiple+disabled、loading）/ dropzone（默认、disabled、files+disabled、
  loading、status error）/ width（number、string）/ id prop / data-testid /
  调用方 aria-describedby / 调用方 aria-required。
- 验收命令与结果（本轮）：
  - `node scripts/parity/parity-dom.mjs FileInput` → fixtures 32/32 ✅
  - `node scripts/parity/parity-css.mjs FileInput` → keys 16 · ✅ 14 · ⚠️ 2（同一原因，见下）· ❌ 0 · 多余属性 0
  - `node_modules/.bin/vitest run packages/core/src/components/FileInput/` → 28/28 ✅

- 类型检查：`node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json` → 本组件目录 0 错误
  （全量仍有其它并行代理未完成文件的错误：Chat / DateInput / Lightbox / MobileNav / PowerSearch /
  SideNav / TopNav 等，非本人范围）。
- 契约审计：`node scripts/audit-contract.mjs` → FileInput 无阻塞项；1 条启发式提醒
  「未发现 data-* 反射」——实际 `data-mode` / `data-status` 由 `themeProps()` 在 computed 中
  生成并 v-bind 到控制盒（与官方一致），属审计正则只看字面量的已知局限。

## DOM 一致性

```html
<div class="astryx-field …">
  <label for="…" class="astryx-field-label">Resume</label>
  <div class="astryx-field__input-status">
    <div class="astryx-file-input" data-mode="input">
      <span class="…"><button type="button" tabindex="0" aria-label="Resume"></button></span>
      <input id="…" type="file" aria-hidden="true" tabindex="-1" class="…" />
      <span aria-hidden="true" data-mode="input" class="astryx-icon … astryx-file-input-icon">…</span>
      <span>Choose file</span>
      <button class="astryx-input-clear-button" aria-label="Clear Resume">…</button>
    </div>
  </div>
</div>
```

- `themeProps('file-input', {mode, status})` 逐字符对齐：`data-mode` 始终输出、
  `data-status` 仅在 status 存在时输出 ✅
- 原生 `<input type="file">`：`accept` / `multiple` / `form`（disabled 时 `form=""`）/
  `aria-hidden="true"` / `tabindex="-1"` / `id` / `{...rest}`（`data-testid` 等落在 input）✅
- 视觉隐藏的 `<button>` 承载可访问名与全部 aria（`aria-disabled` / `aria-busy` /
  `aria-invalid` / `aria-describedby` 组合：description、status message、required、
  调用方 id 顺序与官方一致）✅
- 上传图标 `themeProps('file-input-icon', {mode})` + 尺寸 `sm`(input) / `md`(dropzone) ✅
- 状态图标 `themeProps('input-status-icon', {size:'md', status})`（attached 才有；detached 无）✅
- 内容分支逐条对齐：compact busy（文件名/占位 + Spinner sm）、compact 默认（图标 + 占位/文件名 +
  状态图标）、dropzone busy（Spinner md）、dropzone 有文件（文件名 div）、dropzone 默认
  （图标 md + 占位，拖拽态 "Drop files here"）✅
- 清除按钮（`.astryx-input-clear-button` / `.astryx-input-clear-icon`，aria-label
  `Clear {label}`、tooltip 固定 "Clear"）与官方 Button 组合一致 ✅；`tooltip="Clear"` 的
  SSR 注入（悬空 `aria-describedby` + 惰性 `<template>` 哨兵）随 Button 接线完成
  （见 `docs/parity/Button.md`），但清除按钮只在有 `File` 对象时出现，且 `File` 不可
  JSON 序列化，故不进入 parity fixtures（见「未覆盖」）
- `isRequired` 的视觉隐藏 "Required" span 在校验顺序中的位置与官方一致（Field 槽内、控件之后）✅

## 样式映射（官方 `styles` / `statusBorderStyles` → Vue 内部类）

| 官方 key | 选择器 | 说明 |
| --- | --- | --- |
| `dropzone` | `.astryx-file-input__dropzone` | 23 条声明 + `:focus-within` / reduced-motion / disabled cursor 条件值 |
| `dropzoneHover` | `…__dropzone-hover` | `@media (hover:hover)` 下 `:hover:where(:not(:disabled,[aria-disabled="true"]))` 的 inset box-shadow |
| `dropzoneActive` | `…__dropzone-active` | `border-color: var(--color-accent)` + `background-color: var(--color-accent-muted)` |
| `dropzoneDisabled` | `…__dropzone-disabled` | cursor/opacity + border 条件值（含 focus-within accent） |
| `compact` | `.astryx-file-input__compact` | 24 条声明 + focus-within/hover/reduced-motion 条件值 |
| `compactDisabled` | `…__compact-disabled` | 同 dropzoneDisabled |
| `busy` | `…__busy` | `cursor: default; box-shadow: none` |
| `hiddenInput` | `…__hidden-input` | 9 条视觉隐藏声明（clip 方案） |
| `placeholderText` | `…__placeholder-text` | body 字阶 + secondary 色 + center + `pointer: coarse` 16px 下限 |
| `fileNameText` | `…__file-name-text` | body 字阶 + primary 色 + ellipsis + `flex:1; min-width:0` |
| `fileNameDropzone` | `…__file-name-dropzone` | `text-align:center; white-space:normal` |
| `fileNameCompact` | `…__file-name-compact` | `text-align:start` |
| `placeholderCompact` | `…__placeholder-compact` | `text-align:start; flex:1; min-width:0` |
| `warning`/`error`/`success` | `…__status-*` | `border-color: var(--color-border-*)` |

## L3 ⚠️ 说明（2 条，同一原因）

`dropzone` 与 `compact` 的 `transition-duration`：官方 StyleX 的条件值是
`{default: var(--duration-fast), '@media (prefers-reduced-motion: reduce)': '0s'}`；
spec 抽取器把 `'0s'` 归一化成 `0`，而 parity:css 对我们的裸 CSS 值不做归一化
（保留 `0s`），因此判为值不一致。语义完全等价（`0s` 是 `transition-duration` 的
规范写法；写成 `0` 反而可能被部分浏览器丢弃），保留 `0s`。属工具归一化差异，
不是实现缺陷。

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| `statusVariant='tooltip'` 的浮层（可聚焦状态按钮 + tooltip 层） | ✅ **已接线（2026-11-25，w16）**：可聚焦状态按钮 + `Tooltip` sibling 可见浮层；`aria-describedby` 挂在按钮/trigger |
| `disabledMessage` 的 tooltip 用 `Tooltip` sibling 模式锚定可见容器 | 官方 `useTooltip.renderTooltip` 把 `aria-describedby` 写在视觉隐藏的 trigger 上；Vue 版 Tooltip 不暴露 layer id | hover / 键盘聚焦可显示 tooltip 文案；`aria-describedby` 落在可见容器（不可聚焦）而非 trigger。**该分支不进入 parity fixtures** |
| `Status` tooltip / disabledMessage 的 SSR tooltip 层哨兵 | Layer 关闭时 SSR 只输出 `<template>` | 与官方相同（官方 SSR 同样是 `<template>`），但上述两条 aria 连线差异无法在 L2 归一化 |
| `accept`/`maxSize`/`maxFiles` 校验文案 | ✅ **已接线（2026-11-25，W10-A02）**：全部走共享 i18n（`useComponentTranslator` + `generated-english/FileInput`）；`validateFiles` 接收 `t`（官方同签名） |
| `changeAction` 的 `useOptimistic`/`useTransition` → `pendingValue` + `isBusy` | Vue 无 React transition 模型 | 语义等价：action 期间 busy（Spinner + aria-busy + 禁止选择/清除），结束后回到受控值 |
| `useClickableContainer` 为最小等价物 | 官方 pressable-container 协议（标记属性、按压反馈、safeUrl、Layer surface）未移植 | 嵌套交互元素（清除按钮）点击不会触发选择器；容器无按压反馈；DOM 不变 |
| `useBusyAnnouncement` 直接写共享 polite live region | 官方下一帧判定 + modal 内播报路由 | busy 开始播报一次；模态内路由未移植（随 ModalAnnounce 登记） |
| i18n 数字格式 `{size, number, :: .0 group-off}` → `toFixed(1)` | 同上 | 1 位小数、无分组，与 ICU 模式等价 |
| `xstyle`/`className`/`style` 根样式 | 官方 `FileInputProps` 已移除（FR10 契约） | Vue 版同样不支持；走 `container*` / `control*`（`useFieldInputStyling` 会 dev-warn 并忽略） |
| `changeAction` 之外，`onChange` 由 `emit('change')` 触发（声明的 `onChange` prop 作为监听器被 Vue 调用） | Vue 事件模型 | 与官方签名一致；不重复调用 |

## 未覆盖 / 后续

- **选中文件后的清除按钮**：不进入 parity fixtures。原因：清除按钮只在 `value` 含文件时渲染，
  而 `File` 对象不可 JSON 序列化（fixtures 契约要求可序列化）。Button tooltip 的 SSR 注入
  已不再是阻碍（w9-button-tooltip 已接线），清除按钮的 DOM 结构、aria-label、点击上抛 null、
  焦点返回 trigger 由单测覆盖（`FileInput.test.ts`）。
- **`statusVariant='tooltip'`**：已接线（w16）：可聚焦状态按钮 + `Tooltip` sibling 可见浮层，
  由单测覆盖打开/内容；该分支不进入 parity fixtures（Layer 悬空 id 无法归一化）。
- **`disabledMessage` tooltip**：已用 Tooltip sibling 模式锚定可见容器（行为一致），偏差是
  `aria-describedby` 落在容器而非官方视觉隐藏的 trigger；由单测覆盖 aria-disabled 与容器接线。
- 触摸命中带（`ButtonHitArea` 的 WebKit 邻近点击扩展）已随 Button 子系统接线
  （清除按钮经 `Field/InputClearButton`；见 `docs/parity/composables.md` §5）。
- iOS 触摸焦点恢复的完整行为（`requestAnimationFrame` 已实现；真机验证未做）。
- `xstyle` 与 `className`/`style` 的覆盖顺序由单测覆盖（fixtures 禁止 `xstyle`）。

---

## locale 格式化（Wave 9）

- 官方 `useListFormatter()` + `formatFileSize` 的 number 参数：本仓库
  `formatList(items, locale)` / `formatFileSize(bytes, locale)` 已接 Provider locale
  （`Intl.ListFormat(locale, conjunction/narrow)`；大小数字用
  `Intl.NumberFormat(locale, {1 位小数, useGrouping:false})` 等价官方 number skeleton）。
- `FileInput.vue` 用 `useLocale()` 传给 `validateFiles` / `joinErrorMessages`；默认 `'en'`
  保证既有调用向后兼容。仍是 TEMP-PENDING（W10-A02）：`FileInput.i18n.ts` 的英文文案 shim 未换成
  `useComponentTranslator`（locale 格式化已接好）。

## P4 接线（2026-11-25，w14-wiring）

- 删除英文文案表：`FileInput.vue` / `FileInput.parts.ts` / `FileInputClearButton.vue`
  改用 `useComponentTranslator`（`spinner.loading`、fileSelected/filesSelected、
  dropHint、required、placeholder/placeholderMultiple、triggerWithFiles、clearLabel、
  errorInvalidType/errorMaxSize/errorMaxFiles）；`validateFiles(…, t, locale)` 与官方
  `validateFiles(…, t)` 同形；错误列表用 `useListFormatter()`。
- 数字格式化：官方 `formatFileSize(bytes, t)` 依赖 ICU number skeleton
  （`:: .0 group-off`），共享 ICU 子集不支持 skeleton → 保留等价的
  `Intl.NumberFormat` 实现，移入 `FileInput.format.ts`（无英文文案表）。
- `FileInput.i18n.ts` 仍保留为**两行兼容再导出**：`src/i18n/runtime.test.ts` 从这里
  import `formatFileSize`/`formatList`（该测试不在本条写入范围）。Lead 把 import 改到
  `FileInput.format` 后即可删除该文件。
- 测试：FileInput 28 例 + i18n runtime 23 例通过。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。