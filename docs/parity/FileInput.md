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
| `statusVariant='tooltip'` | 紧凑模式、拖放模式和加载态都保留可聚焦状态按钮；主触发按钮和状态按钮引用同一个浮层 ID | 支持悬停、键盘焦点；无悬停设备点击切换，失焦或 Escape 交回预览逻辑 |
| `disabledMessage` | 浮层锚定可见容器，视觉隐藏的可聚焦触发按钮使用 `aria-describedby` | 支持悬停和键盘焦点 |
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
- **状态和禁用提示**：这两个分支的 L2 fixtures 尚未覆盖。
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
