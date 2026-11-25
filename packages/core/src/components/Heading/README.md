# Heading（语义标题）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Heading/)
> `src/Heading/Heading.tsx`（380 行）+ `src/Heading/index.ts`（34 行）+ `src/Text/text.stylex.ts`（共享样式）
> + `src/Text/Heading.doc.mjs`。一致性报告：[docs/parity/Heading.md](../../../../../docs/parity/Heading.md)。

`level`（1–6）决定语义标签 `h1`–`h6` 与主题字号；`type="display-*"` 可覆盖视觉字号而保留语义标签。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Heading.vue` | SFC：`h1`–`h6` 多态 + 条件截断 tooltip；`@layer astryx-base` 样式 |
| `Heading.types.ts` | `HeadingProps` / `HeadingLevel` / `HeadingType` / `HeadingTypeMap` |
| `Heading.fixtures.ts` | parity:dom 输入，34 条 fixtures |
| `Heading.test.ts` | 11 用例：level→tag、aria-level、非法 level 回退+警告、截断分支 |
| `index.ts` | 导出组件与类型（= 官方 `Heading/index.ts` 导出集合） |

共享模块按官方 import 图从 `../Text/` 引用：`useTruncation` / `useTruncationTooltipInterest` /
`TruncationTooltip.vue`（官方 `Heading.tsx` 即 `import '../Text/*'`）。这一点在
`docs/parity/Heading.md` 登记为「与官方模块图一致」的跨目录私有引用例外。

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `level: 1 \| 2 \| 3 \| 4 \| 5 \| 6`（必填） | `level` | 反射 `data-level`；映射 `levelToTag` h1–h6；非法值回退 h2 并 `useDevWarning` 警告一次 |
| `type?: 'display-1' \| 'display-2' \| 'display-3'`（+ 主题扩展） | `type` | 反射 `data-type`（仅传入时）；display-* 覆盖 level 字号/行高/默认字重 |
| `weight?: TextWeight` | `weight` | 反射 `data-weight`（仅传入时；与 Text 不同，标题官方反射） |
| `accessibilityLevel?: 1..6` | `accessibilityLevel` | 与 `level` 不同时输出 `aria-level`（相同则不输出） |
| `color?: TextColor`（默认 primary） | `color` | 反射 `data-color` |
| `display?: 'inline' \| 'block'`（默认 block） | `display` | 内部修饰类；截断/`hasCapsize` 时静默 block |
| `maxLines` / `hasTruncateTooltip` / `wordBreak` / `textWrap` / `justify` / `hasCapsize` / `hasStrikethrough` | 同名同类型 | 与 Text 同语义；多行截断为**内联 `-webkit-line-clamp`** |
| `children: ReactNode` | **默认插槽** | |
| `ref?: React.Ref<HTMLHeadingElement>` | 组件 `ref` → `el` | `defineExpose({el})` |
| `className` / `style` / `id` / `aria-*` / 原生事件 | attrs 透传 | `inheritAttrs:false` + 官方展开顺序 |

## DOM 契约

```html
<h2 class="astryx-heading astryx-heading--display-block astryx-heading--justify-start"
    data-level="2" data-color="primary">Section</h2>

<h1 class="astryx-heading astryx-heading--display-block astryx-heading--justify-start"
    data-level="1" data-color="primary" data-type="display-1" data-weight="bold">Hero</h1>

<h2 class="astryx-heading astryx-heading--display-block astryx-heading--justify-start"
    aria-level="3" data-level="2" data-color="primary">Sidebar section</h2>
```

官方主题 CSS target：`.astryx-heading[data-level=…]`、`[data-type=…]`、`[data-color=…]`、`[data-weight=…]`。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

与 Text 相同（`Heading` 使用同一套截断/tooltip 模块）：

| 项 | 类型 | 说明 |
| --- | --- | --- |
| 截断 tooltip（`../Text/TruncationTooltip.vue`） | ✅ 已接线（2026-11-25，经 Text 组合 Tooltip/Layer） | — |
| `useTruncation` 自管理 observer | **TEMP-PENDING（G5）** | 语义等价 |
| L3 覆盖不足 | 工具限制 | `Heading.json` spec 无本地 `styleKeys`（样式来自 `importedStyleModules: Text.json/utils.json/hooks.json`）；parity:css 标 ⚠️ 覆盖不足，属工具限制非实现缺陷。见 parity 文档 |
| 非法 level 的警告时机 | Vue 语义 | 官方 `useDevWarning` 在 effect 中警告 → Vue `useDevWarning` 在 `onMounted`/依赖变化后判定；SSR 不警告（与官方 SSR 一致） |

## 示例

```vue
<script setup lang="ts">
import {Heading} from '@syntrofic/core/Heading';
</script>

<template>
  <Heading :level="1">Page title</Heading>
  <Heading :level="2">Section</Heading>
  <!-- 视觉层级与文档大纲分离 -->
  <Heading :level="2" :accessibility-level="3">Sidebar section</Heading>
  <!-- display 级视觉，仍输出 h1 -->
  <Heading :level="1" type="display-1">Hero title</Heading>
  <Heading :level="2" :max-lines="1">Very long section title…</Heading>
  <Heading :level="3" color="secondary">Muted heading</Heading>
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Heading/Heading.test.ts   # 11 passed
node scripts/parity/parity-dom.mjs Heading   # fixtures ✅ 34 / ❌ 0
node scripts/parity/parity-css.mjs Heading   # ⚠️ 覆盖不足（共享 style 模块，见 parity 文档）
```
