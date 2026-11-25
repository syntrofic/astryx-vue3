# Field Label

> 状态：**todo** · Tier 3 · 表单 · 官方分类：Form Controls / Field · 官方源码 `Field`（2547 行）

Standalone label group for one control or a caller-labelled group, with optional supporting text, optionality indicators, icon, and tooltip.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Label text, always rendered for accessibility. |
| `inputID` | `string` | ✅ | `` | ID of the input this label is for. |
| `labelID` | `string` |  | `` | ID applied to the label element itself. Use it with `aria-labelledby` when `isGroupLabel` is true. |
| `isGroupLabel` | `boolean` |  | `false` | Render a span that can name a group instead of a native label for one control. |
| `isLabelHidden` | `boolean` |  | `false` | Visually hide the label and description while keeping both available to assistive technology. |
| `isDisabled` | `boolean` |  | `false` | Use disabled label presentation for the associated control. |
| `isOptional` | `boolean` |  | `false` | Show the localized optional indicator unless it matches FormLayout's default optionality. |
| `isRequired` | `boolean` |  | `false` | Show the localized required indicator unless it matches FormLayout's default optionality. |
| `labelIcon` | `ReactNode \| IconType` |  | `` | Icon before the label text; pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. |
| `labelTooltip` | `string` |  | `` | Help text for an info button after the label, named "About {label}". Hover and keyboard focus preview it; a tap, click, Enter, or Space opens it and never focuses or toggles the control. |
| `description` | `ReactNode` |  | `` | Supporting content displayed below the label and kept separate from the control's accessible name. |
| `descriptionID` | `string` |  | `` | ID applied to the supporting description for caller-owned `aria-describedby` wiring. |
| `ref` | `React.Ref<HTMLLabelElement>` |  | `` | Ref forwarded to the label element. Group mode currently renders a span. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles applied to the label element after its base and state styles. |
| `className` | `string` |  | `` | CSS class name appended to the label element. |
| `style` | `React.CSSProperties` |  | `` | Inline styles applied to the label element after StyleX inline styles. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# FieldLabel 一致性报告

- 官方来源：`packages/core/src/Field/FieldLabel.tsx`（393 行）+ `FieldLabel.doc.mjs`
- Vue 实现：`packages/core/src/components/Field/`（`FieldLabel.vue` + `FieldLabelElement.vue` +
  `useInputContainer.ts` + `useResolvedOptionality.ts` + `i18n.ts`）
- 结论：DOM ✅（15 fixtures）/ 样式 ✅（part of Field keys 47 · label/labelDisabled/srOnly/
  optionalRequired/description/descriptionClickable 全 ✅；`infoTipHidden` 由内部类承接，
  见偏差 1）/ 行为 ✅（单测 16 用例）
- 覆盖：fixtures 15 条，覆盖默认 / labelID / group label / hidden / disabled / required /
  optional / labelIcon / description / description（hidden）/ required+disabled+description /
  group label + description / labelTooltip（普通 / 带 description / 隐藏 label）。单测覆盖：
  description 点击转发（含 group label 不转发）、`data-pressable-container` 挂载后写入、
  真实 InfoTip（aria-label "About {label}" / aria-describedby / aria-expanded=false）、
  隐藏 label 的 info 按钮内部类、官方文案（` ∙ Required` / ` ∙ Optional` 的空格与 U+2219 逐字一致）。
- 已登记偏差：
  1. **`labelTooltip` 的 InfoTip 已接线（本条已清）**：官方渲染
     `<InfoTip content={labelTooltip} label="About {label}" xstyle={infoTipHidden}/>`；Vue 版直接
     复用已落地的 `components/InfoTip`（其自身组合 Tooltip + Layer），删除最小等价物
     `FieldLabelInfoTip.vue`。隐藏 label 时通过内部类
     `astryx-field-label__info-tip--hidden` 承接官方 `styles.infoTipHidden`
     （`:focus-visible` 回到文档流；InfoTip 按钮是宿主，位置由该类决定）。
     `labelTooltip` 三种分支已恢复进 parity fixtures，DOM 与官方逐节点一致。
  2. **`description` 类型收窄**：官方 `ReactNode`（可含链接等富节点）→ Vue `string`。
     富节点描述需调用方用插槽组合，暂不支持。
  3. **`labelIcon` VNode**：官方 `ReactNode | IconType`；Vue 支持语义名字符串与组件，
     VNode 图标暂不支持。
  4. **i18n 已接线（本条已清）**：i18n 子系统（`src/i18n`）已移植；`Field/i18n.ts` 用
     `registerEnglishFallback` 注册官方 generated-english 的 key（Required / Optional /
     About {label} / Clear），`FieldLabel` 用 `useFieldTranslator()` 取文案（含 ICU
     `{label}` 插值）。
5. **description 点击转发**（**TEMP-PENDING（W10-A07：共享 hooks）**）
     `useClickableContainer`（含 safeUrl / 按压反馈 / press box）。Vue 版实现必要子集：
     嵌套交互元素不转发、文本选择时不转发、popup trigger 用 `.click()`、其余 `.focus()`；
     `data-pressable-container` 在挂载后写入（SSR 不输出，与官方一致）。
  6. **label 元素拆分**：官方用一段 JSX 在多个包裹分支复用 label 节点；Vue 模板无局部模板片段，
     拆为内部组件 `FieldLabelElement.vue`（DOM 输出一致，parity 已验证）。
- 未覆盖：
  - 富节点 description（见偏差 2）。
  - 触摸命中带（InfoTip 的 `useTouchHitArea`）已随 `composables/useTouchHitArea.ts` 接线
    （见 docs/parity/InfoTip.md / `docs/parity/composables.md` §5）。
- 验收命令：
  ```bash
  node_modules/.bin/vitest run packages/core/src/components/Field/FieldLabel.test.ts   # 16 passed
  node scripts/parity/parity-dom.mjs FieldLabel                                        # 15/15 ✅
  node scripts/parity/parity-css.mjs Field   # FieldLabel 的 style keys 归在 Field 单元
  ```


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**修复前**：1/15 ❌ `label-tooltip-hidden` 官方 800×1 vs Vue 800×21。

**根因**：`isLabelHidden` 时官方 `styles.infoTipHidden`（作为 InfoTip 的 xstyle 最后应用）把 info 按钮
改成 `position:absolute`、不占布局槽；Vue 的 `.astryx-field-label__info-tip--hidden`(0,1,0) 被
InfoTip 的 `.astryx-info-tip__trigger { position: relative }`(0,1,0，样式表在后) 反压 → 按钮回到文档流，
多出 20px 行高。

**修法**：`FieldLabel.vue` 用 `.astryx-field-label__info-tip--hidden.astryx-info-tip__trigger`(0,2,0)
（`:focus-visible` 分支同步）。

**修复后**：15/15 ✅、最大差异率 0.000%。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。