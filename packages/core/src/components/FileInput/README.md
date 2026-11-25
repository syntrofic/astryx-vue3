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
