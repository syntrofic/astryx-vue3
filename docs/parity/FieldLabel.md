# FieldLabel 一致性报告

**0.7.23 复核**　可见标签使用 `--font-weight-medium`，说明和可选性标记沿用正常字重。中性浅色主题下 15 组 Chromium 首屏逐像素对照均无差异。

- 官方来源：`packages/core/src/Field/FieldLabel.tsx`（397 行）+ `FieldLabel.doc.mjs`
- Vue 实现：`packages/core/src/components/Field/`（`FieldLabel.vue` + `FieldLabelElement.vue` +
  `useInputContainer.ts` + `useResolvedOptionality.ts` + `i18n.ts`）
- 结论：DOM ✅（15 fixtures）/ 样式 ✅（part of Field keys 57 · label/labelDisabled/srOnly/
  optionalRequired/description/descriptionClickable 全 ✅；`infoTipHidden` 由内部类承接，
  见偏差 1）/ 行为 ✅（单测 16 用例）
- 覆盖：fixtures 15 条，覆盖默认 / labelID / group label / hidden / disabled / required /
  optional / labelIcon / description / description（hidden）/ required+disabled+description /
  group label + description / labelTooltip（普通 / 带 description / 隐藏 label）。单测覆盖：
  description 点击转发（含 group label 不转发）、`data-pressable-container` 挂载后写入、
  真实 InfoTip（0.7.23 的 `aria-label` 默认为 “About {label}”，`aria-describedby` 指向内容，显示时 `aria-controls` 指向浮层）、
  隐藏 label 的 info 按钮内部类、官方文案（` ∙ Required` / ` ∙ Optional` 的空格与 U+2219 逐字一致）。
- 已登记偏差：
  1. **`labelTooltip` 的 InfoTip 已接线（本条已清）**：官方渲染
     `<InfoTip content={labelTooltip} label="About {label}" xstyle={infoTipHidden}/>`；Vue 版直接
     复用已落地的 `components/InfoTip`（其自身组合 Tooltip + Layer），删除最小等价物
     `FieldLabelInfoTip.vue`。隐藏 label 时通过内部类
     `astryx-field-label__info-tip--hidden` 承接官方 `styles.infoTipHidden`
     （`:focus-visible` 回到文档流；InfoTip 按钮是宿主，位置由该类决定）。
     `labelTooltip` 三种分支已恢复进 parity fixtures，DOM 与官方逐节点一致。
  2. **`description`**：Vue 接受 `VNodeChild`，可渲染带链接或其他节点的说明。
     说明保留独立的 DOM 和 ID，链接仍可独立操作。富节点及其点击转发待验收。
  3. **`labelIcon`**：Vue 使用共享图标渲染入口处理语义名、组件及 VNode。
     自定义组件使用 `sm` 尺寸和继承色。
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
