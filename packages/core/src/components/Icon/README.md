# Icon 组件（Vue 3 版）

> 官方来源：`@astryxdesign/core@0.7.17` 的 `src/Icon/`（`Icon.tsx` 523 行、`ComponentIcon.tsx` 71、
> `useIcon.ts` 55、`globalIconRegistry.tsx` 595、`defaultIcons.tsx` 294、`IconSize.stylex.ts` 86、
> `IconDefaultSizeContext.ts` 28、`index.ts` 141；共 **1793 行**）+ `Icon.doc.mjs` +
> 7 套官方主题的 `theme-<slug>/src/icons.tsx` + `lucide-react@1.78.0`。
> 一致性报告：[`docs/parity/Icon.md`](../../../../../docs/parity/Icon.md)。

图标系统分三层：

| 层 | 文件 | 说明 |
| --- | --- | --- |
| 数据（自动生成） | `packages/core/src/icons/generated.ts` | 由 `scripts/gen-icons.mjs` 从官方源码静态解析（勿手改） |
| 数据入口 | `packages/core/src/icons/index.ts` | `renderIconGlyph()`、7 套主题图标注册表、生成元信息 |
| 组件 / 注册表 | `packages/core/src/components/Icon/` | `Icon`、`ComponentIcon`、`renderIconSlot`、注册表、尺寸上下文 |

---

## 1. 文件

| 文件 | 对应官方 | 内容 |
| --- | --- | --- |
| `Icon.vue` | `Icon.tsx` | 组件（字符串模式 + 组件模式、ARIA、尺寸/颜色契约、ref 转发） |
| `Icon.types.ts` | `Icon.tsx` 类型 + `IconSize.stylex.ts` | `IconProps` / `IconColor` / `IconSize` / `IconType` / `IconVariant(Map)`；尺寸常量 |
| `registry.ts` | `globalIconRegistry.tsx` | 全局注册表、解析语义、`componentIcons` 槽、Vue 主题来源 provide/inject |
| `IconDefaultSizeContext.ts` | `IconDefaultSizeContext.ts` | 默认尺寸上下文 + `useIconSize` |
| `useIcon.ts` | `useIcon.ts` | `useIcon` / `useComponentIcon` composables |
| `ComponentIcon.ts` | `ComponentIcon.tsx` | 组件图标槽共享渲染器 |
| `renderIconSlot.ts` | `Icon.tsx` `renderIconSlot` | 图标槽统一渲染入口 |
| `IconEntryRenderer.ts` | `Icon.tsx` `IconFromRegistry` 渲染 | 内部：把解析出的条目渲染为 VNode |
| `Icon.fixtures.ts` | — | parity-dom 输入（65 条） |
| `Icon.test.ts` | `Icon.test.tsx` | 40 个用例 |
| `index.ts` | `Icon/index.ts` | 公开导出 |

---

## 2. API 映射

### 2.1 Props（官方同名同类型）

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `icon` | `IconType \| IconName \| NamespacedIconName` | 必填 | 语义名 / namespaced 键 / SVG 组件 |
| `color` | `IconColor`（20 个） | `'inherit'` | 语义色 → `--color-icon-*` 令牌；调色板色 → `--color-icon-<hue>` |
| `size` | `'xsm' \| 'sm' \| 'md' \| 'lg'` | 上下文默认，否则 `'md'` | 0.75 / 1 / 1.25 / 1.5rem（16px 根字号下 12/16/20/24px） |
| `variant` | `IconVariant`（可增强） | — | 只选择图稿，**绝不写入 DOM**、没有主题选择器 |
| `label` | `string` | — | 有含义图标：`role="img"` + `aria-label`，移除默认 `aria-hidden`；空串=装饰性 |
| `xstyle` | `XStyle`（普通 CSS 属性对象/数组） | — | 官方为 StyleX 样式（ADR-5 全局偏差） |
| `className` | `string` | — | 与 `class` attr 一样合并到根元素 |
| `style` | `CSSProperties` | — | 合并到根元素内联样式（在组件样式之后） |

其余 SVG 属性（`fill`、`data-*`、`aria-*`、事件等）经 Vue fallthrough attrs 透传到根元素，
与官方 `{...props}` 展开等价；类型面未穷举（见 §4 偏差）。

### 2.2 Slots / events / model

无插槽、无事件、无 `v-model` —— 图标没有子内容与交互状态回调。

### 2.3 ref

官方 `ref` 是指向渲染出的 `<svg>` 的 ref（字符串模式是 span 内的 svg）。Vue 版用 `defineExpose`：

```vue
<script setup lang="ts">
const iconRef = ref<{el?: SVGSVGElement} | null>(null);
onMounted(() => console.log(iconRef.value?.el)); // <svg …>
</script>
<template>
  <Icon ref="iconRef" icon="close" />
</template>
```

### 2.4 其它导出

- `ComponentIcon` / `useComponentIcon`：组件图标槽（官方内部模块；Vue 组件目录之间经 index 引用）。
- `renderIconSlot(icon, {size, color})`：把「语义名 / 组件 / VNode」统一渲染为 Icon。
- `provideIconThemeSource(source)` / `useIconThemeSource()`：主题图标来源上下文（官方 `<Theme>` 的图标面）。
- `IconDefaultSizeProvider` / `provideIconDefaultSize` / `useIconSize`：组件自有默认尺寸。
- `useIcon(name)`：通过 `.value` 读取已解析的 Vue 节点，可直接交给 Vue 渲染。
- `registerIcons` / `getIconRegistry` / `getIcon` / `getExtendedIcon` / `resetIcons` /
  `resolveIcon` / `resolveComponentIcon`：全局注册表 API。可登记 Vue 节点、节点数组或生成的 SVG 图形数据。低层读取可返回原始图形数据。
- `defaultIconGlyphs` / `lucideIconGlyphs` / `themeIconMappings` / `iconGeneration` /
  `themeIconRegistries` / `neutralIconRegistry` … / `renderIconGlyph`：生成的图标数据。

---

## 3. 用法

```vue
<script setup lang="ts">
import {Icon, neutralIconRegistry, provideIconThemeSource} from '@syntrofic/core/Icon';

// ① 主题图标：把官方主题的 29 个 lucide 图稿提供给子树（§4 偏差 1）
provideIconThemeSource({icons: neutralIconRegistry});

// ② 或者应用级注册（等价官方 registerIcons）
// registerIcons(neutralIconRegistry);
</script>

<template>
  <!-- 语义名：主题图标 → 全局注册 → 内置兜底 -->
  <Icon icon="close" />
  <Icon icon="chevronDown" size="sm" color="secondary" />
  <!-- 有含义的独立图标：可访问名称 -->
  <Icon icon="success" label="Completed" color="success" />
  <!-- 装饰性图标：默认 aria-hidden -->
  <Icon icon="search" />

  <!-- 组件模式：直接传 SVG 组件（任意图标库） -->
  <Icon :icon="MyBrandGlyph" size="lg" color="accent" />

  <!-- 组件自带默认尺寸：后代 Icon 继承 -->
  <IconDefaultSizeProvider value="sm">
    <Icon icon="copy" />
  </IconDefaultSizeProvider>
</template>
```

自定义 / 品牌图标注册：

```ts
import {registerIcons, type IconGlyph} from '@syntrofic/core/Icon';

const brandGlyph: IconGlyph = {
  viewBox: '0 0 24 24',
  attrs: {fill: 'currentColor', 'aria-hidden': 'true'},
  nodes: [{tag: 'path', attrs: {d: 'M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z'}}],
};
registerIcons({'brand:star': brandGlyph});
```

`registerIcons` 也接受 `({size, variant}) => IconGlyph` 的纯同步函数（与官方 `IconEntry` 一致）：

```ts
registerIcons({info: ({size}) => (size === 'sm' ? smallGlyph : normalGlyph)});
```

> 注意：注册表里的函数一律按官方语义解释为「request → 可渲染值」的纯函数；
> 自定义 **组件** 请直接传给 `icon` prop。

---

## 4. 已登记偏差（详见 `docs/parity/Icon.md`）

1. **主题图标接线**：`defineTheme({icons, iconVariants, componentIcons})` 提供主题级图标和组件槽。主题包的图形数据也可直接传给注册表。
2. **上下文作用域**：官方 `IconDefaultSizeContext` 是 layer-scoped context；Layer **已移植**
   （`components/Layer`），但官方 `createLayerScopedContext` 的边界复位钩子未移植，
   Vue 版用普通 provide/inject（Teleport/Layer 场景的隔离待 Layer 落地）。
3. **注册表共享**：同一 Vue 运行时加载的多份 Core 共享注册表，每个 Vue 运行时保有自己的图标条目。
4. **ref**：官方 `ref` prop → Vue 组件实例的 `defineExpose({el})`。
5. **Composables 返回值**：`useIcon` / `useComponentIcon` / `useIconSize` 返回 computed ref
   （官方同步返回节点/尺寸）；`.value` 读取，主题切换可响应。
6. **类型面**：`IconProps` 未 `extends SVGAttributes`（Vue SFC 编译器无法解析外部 Omit 基类）；
   额外 SVG 属性运行时仍经 attrs 透传。
7. **iconBoxSizeStyles**：官方组件自有图标盒的样式（`iconBoxSizeStyles`）由槽所有者组件使用，
   `Icon.vue` 本身不渲染该形态；Vue 版导出尺寸常量 `iconSizeValues` 供其使用（parity:css 4 条 ⚠️）。
8. `icon` 完全缺省时官方 React 会抛错（渲染 undefined 元素）；Vue 版渲染空内容。
