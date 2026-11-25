# Field Status

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / Field · 官方源码 `FieldStatus`（345 行）

Status message component for form field validation feedback. Messages are announced to screen readers through persistent live regions (assertive for errors, polite otherwise), so conditional mounting is safe.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `type` | `'error' \| 'warning' \| 'success'` | ✅ | `` | Status type. |
| `message` | `string` | ✅ | `` | Status message text. |
| `id` | `string` |  | `` | ID for aria-describedby association. |
| `variant` | `'attached' \| 'detached'` |  | `'attached'` | Visual variant: attached overlaps the input, detached floats below. |

## Vue 用法

# FieldStatus（字段状态消息框）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/FieldStatus/)
> `FieldStatus.tsx`（263 行）、`useFieldStatusAnnouncement.ts`（45 行）、`index.ts`（37 行）、
> `FieldStatus.doc.mjs`；入场动画来自 `src/hooks/useEntryAnimation.ts`。
> 一致性报告：[docs/parity/FieldStatus.md](../../../../../docs/parity/FieldStatus.md)。

字段的状态消息：`attached` 贴在输入框下方（与上方控件重叠、背景伸到控件下半部后面），
`detached` 独立成块并带状态图标。消息通过常驻 live region 播报（error assertive，其余 polite）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `FieldStatus.vue` | SFC：根 `<div class="astryx-field-status" data-type data-variant>`；detached 分支渲染图标 |
| `FieldStatus.types.ts` | `FieldStatusProps` / `FieldStatusVariant` / `FieldStatusVariantMap`（可扩展） |
| `FieldStatus.fixtures.ts` | 8 条 fixtures（3 type × 2 variant + deprecated tooltip + 长消息换行） |
| `FieldStatus.test.ts` | 15 用例：结构/枚举/图标/live region 播报/attrs/样式契约 |
| `useFieldStatusAnnouncement.ts` | 官方播报时机（挂载即播报 + 消息/类型变化再播报） |
| `useEntryAnimation.ts` | 入场动画（TEMP-PENDING motion：内部类 + 可读 keyframes） |
| `entryAnimation.css` | slideDown keyframes + 动画声明（SFC 用 `@import` 引入，L3 不计为多余属性） |
| `index.ts` | 官方导出集合 + Vue 增补（`useFieldStatusAnnouncement` / `useEntryAnimation`） |
| `README.md` | 本文件 |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `type: 'warning' \| 'error' \| 'success'` | 同名 | 反射 `data-type`；错误用 assertive 播报 |
| `message: string` | 同名 | attached 直接作为文本；detached 在 content span 内 |
| `variant?: 'attached' \| 'detached' \| 'tooltip'` | 同名，默认 `attached` | `tooltip` 是 deprecated 值：仍渲染普通消息框（官方行为） |
| `id` / `aria-*` / `data-*` / 事件 | attrs 透传 | 根元素（Field 用 `status.messageID` 传 id） |
| `xstyle` | `xstyle`（普通 CSS 对象/数组） | 合并进根元素内联样式 |
| `ref` | attrs `ref` | 根元素 |

## DOM 契约（parity:dom 8/8 ✅）

```html
<!-- attached：只有消息文本，没有图标（状态图形在上方控件上） -->
<div class="astryx-field-status" data-type="error" data-variant="attached">This field is required</div>

<!-- detached -->
<div class="astryx-field-status" data-type="warning" data-variant="detached">
  <span class="astryx-field-status__content">
    <span class="astryx-field-status__icon">
      <span aria-hidden="true" data-type="warning"
            class="astryx-icon astryx-icon__wrapper astryx-field-status-icon"
            data-size="sm" data-color="inherit"><svg …></svg></span>
    </span>
    <span>warn</span>
  </span>
</div>
```

- 稳定类 `astryx-field-status` + `data-type` / `data-variant`（官方 `themeProps('field-status', {type, variant})`）；
- detached 图标是官方声明的**同元素主题 target**：`astryx-field-status-icon` 类 + `data-type` 落在
  `Icon` 的 span 上（官方 `themeProps('field-status-icon', {type})` 展开到 Icon）；
- 不输出 `role`/`aria-live`：播报走常驻 live region（官方设计）；
- forced-colors 下 `outline-*: CanvasText` 边界原样保留。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 / 替换时机 |
| --- | --- | --- |
| 入场动画实现 | TEMP-PENDING motion | 官方 `useEntryAnimation` 用 StyleX 原子类 + 哈希 keyframes；Vue 版用内部类 + 可读 keyframes（存于 `entryAnimation.css`，SFC `@import`，L3 不计声明）。`prefers-reduced-motion: reduce` → `animation-name: none` 一致 |
| hydration 动画判定 | 行为差异 | 官方 SSR/hydration 元素不播动画；Vue 3 无公开 hydration 标志（composables/useIsHydrating 折中），hydration 场景可能播一次。parity:dom 是 SSR 渲染，不输出动画类，不受影响 |
| 动画预设 | 部分移植 | 官方 hook 提供 slideDown/slideUp/fadeIn/scaleIn 四预设；Vue 版 `useEntryAnimation` 返回四者对应的内部类，但 `entryAnimation.css` 目前只声明了 FieldStatus 使用的 slideDown（其余预设按需补充） |

## 示例

```vue
<script setup lang="ts">
import {FieldStatus} from '@syntrofic/core/FieldStatus';
</script>

<template>
  <FieldStatus type="error" message="This field is required" />
  <FieldStatus type="warning" message="This will be visible to others" variant="detached" />
  <FieldStatus type="success" message="Saved" id="email-status" />
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/FieldStatus   # 15 passed
node scripts/parity/parity-dom.mjs FieldStatus                          # 8 fixtures ✅
node scripts/parity/parity-css.mjs FieldStatus                          # keys 8 · ✅ 8 · ❌ 0
```

## 一致性

# FieldStatus 一致性报告

- 官方来源：`packages/core/src/FieldStatus/FieldStatus.tsx`（263 行）+
  `useFieldStatusAnnouncement.ts`（45 行）+ `index.ts`（37 行）+ `FieldStatus.doc.mjs`；
  入场动画来自 `src/hooks/useEntryAnimation.ts`
- Vue 实现：`packages/core/src/components/FieldStatus/`
- 结论：DOM ✅（8 fixtures）/ 样式 ✅（keys 8 · ✅ 8 · ❌ 0）/ 行为 ✅（单测 15 用例）
- 覆盖：fixtures 8 条：attached（warning/error/success）、detached（warning/error/success）、
  deprecated `tooltip` variant、长消息换行。单测另覆盖：live region 播报（error → assertive，
  warning → polite，消息变化重新播报）、`id` 透传（Field 的 status.messageID 连线）、
  `aria-*`/事件透传、xstyle。
- 已登记偏差 / 缺口（GAP 依赖见 docs/09-known-gaps.md）：
  1. **入场动画实现**（**TEMP-PENDING（W10-A06：motion 子系统已落地，待接线）**）
     keyframes；Vue 版用内部类 `astryx-field-status--entry-slide-down` + 可读 keyframes（声明在
     `entryAnimation.css`，由 SFC `@import` 引入）。选择该形态的原因：animation-* 声明来自独立
     hero hook、不属 `FieldStatus.tsx` 的 `stylex.create`，若内联在 SFC `<style>` 会被 parity:css
     记为「多余属性」；`@import` 的声明不进入 L3 静态声明集，但 Vite 构建时仍内联生效。
     `prefers-reduced-motion: reduce` → `animation-name: none` 与官方一致。
  2. **hydration 动画判定**（行为差异）：官方 SSR/hydration 的元素不播动画；Vue 3 无公开
     hydration 标志（`composables/useIsHydrating` 折中），hydration 场景可能播放一次；
     parity:dom 为 SSR 渲染，不输出动画类，不受影响。
  3. **动画预设覆盖**：官方 hook 提供 slideDown/slideUp/fadeIn/scaleIn；Vue 版
     `useEntryAnimation` 返回四者类名，但当前只声明了 FieldStatus 实际使用的 slideDown
     （其它预设按需补充声明）。
- 未覆盖：无（`tooltip` variant 的 deprecated 行为官方语义即「普通消息框」，已覆盖）。
- 验收命令：
  ```bash
  node_modules/.bin/vitest run packages/core/src/components/FieldStatus
  node scripts/parity/parity-dom.mjs FieldStatus
  node scripts/parity/parity-css.mjs FieldStatus
  ```


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**修复前**：1/8 ❌ `deprecated-tooltip-variant` 官方 800×36 vs Vue 800×20。

**根因**：官方实现是 `variant === 'attached' ? styles.attached : styles.detached` —— **任何非 attached
变体（含 `tooltip`）都拿 detached 盒模型**；Vue 的 CSS 只匹配了 `[data-variant='detached']`，
tooltip 变体丢了 margin/padding。

**修法**：`FieldStatus.vue` 的 detached 规则选择器加 `[data-variant='tooltip']`。

**修复后**：8/8 ✅、最大差异率 0.000%。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。