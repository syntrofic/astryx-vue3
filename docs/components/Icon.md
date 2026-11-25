# Icon

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Content / Icon · 官方源码 `Icon`（1793 行）

Icons are small visual symbols that represent actions, objects, or concepts. They improve scannability and reinforce meaning alongside text. Supports both direct SVG components and semantic icon names that adapt to the active theme.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `icon` | `IconName \| NamespacedIconName \| ComponentType<SVGProps>` | ✅ | `` | Semantic icon name or SVG component. Valid semantic names: close, chevronDown, chevronLeft, chevronRight, chevronsLeft, chevronsRight, check, success, error, warning, info, calendar, clock, externalLink, menu, moreHorizontal, search, upload, arrowUp, arrowDown, arrowsUpDown, funnel, eyeSlash, viewColumns, copy, checkDouble, wrench, stop, microphone. A namespaced key such as `richtext:bold` names a glyph that one component or library registers, and a theme can replace it by key; a namespaced key that nothing registers renders nothing. For any icon not in this list, pass an SVG component directly (e.g. import from lucide-react or @heroicons/react). Note: this prop is called `icon`, not `name`; a call with only `name` renders that glyph and warns in development. |
| `color` | `'primary' \| 'secondary' \| 'tertiary' \| 'disabled' \| 'accent' \| 'info' \| 'success' \| 'error' \| 'warning' \| 'inherit' \| 'blue' \| 'red' \| 'green' \| 'gray' \| 'cyan' \| 'teal' \| 'yellow' \| 'orange' \| 'pink' \| 'purple'` |  | `'inherit'` | Color variant mapped to Astryx icon color tokens. Semantic values (primary through warning) follow the role, and inherit uses the surrounding text color. On the web, Icon also accepts the palette values blue, red, green, gray, cyan, teal, yellow, orange, pink, and purple, which pick a non-semantic hue. |
| `size` | `'xsm' \| 'sm' \| 'md' \| 'lg'` |  | `Contextual; otherwise 'md'` | Icon size. xsm, sm, md, and lg are 12, 16, 20, and 24px at a 16px root and scale with the root font size; a theme sets a size's glyph dimension with width and height, in px or rem, on components.icon['size:sm'] (and the other sizes). An explicit value wins. When omitted, Icon uses the nearest default supplied by an owning Astryx component for its icon slot, then falls back to md when no contextual default exists. |
| `variant` | `IconVariant` |  | `` | Requests the active theme's alternate artwork for a semantic icon name, such as 'filled'. Names come from IconVariantMap, which an application augments from @astryxdesign/core/Icon; Astryx defines none. The theme's icon entry receives the variant only when the active theme lists it in iconVariants (and, for an entry the theme inherited, the theme that defined the entry lists it too); otherwise it draws its normal artwork. Ignored by an icon component passed directly. Selects artwork only: it is not written to the DOM and has no theming selector. |
| `label` | `string` |  | `` | Accessible name for a MEANINGFUL, standalone icon (a status glyph or icon-only indicator with no adjacent text). Setting it exposes the icon to screen readers as role="img" with this text as the accessible name (aria-label) and removes the default aria-hidden. Omit it (default) for decorative icons and the icon stays hidden from assistive tech (aria-hidden="true"). This is the accessible-name / alt-text prop for icons: one prop instead of manually setting aria-label + role + aria-hidden. An empty string is treated as decorative. Do not set it when an interactive parent (Button, IconButton, link) already names the control. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for customization (color, size, opacity). Folded into the icon's own stylex.props() call so it composes with the base color/size styles. Must be a stylex.create() value, not an inline style object like style={{}}. |
| `className` | `string` |  | `` | Class name added to the rendered glyph, beside the astryx-icon target class. |
| `style` | `CSSProperties` |  | `` | Inline styles merged onto the rendered glyph after Icon's own size and color styles. |
| `ref` | `Ref<SVGSVGElement>` |  | `` | Ref to the rendered SVG element, for an icon component and for a semantic or namespaced name. For a name, it is the <svg> inside the wrapper, or null when the resolved glyph has no <svg>. |

**关键词**：`icon`、`svg`、`glyph`、`symbol`、`pictogram`、`graphic`、`vector`、`arrow`、`chevron`、`caret`、`checkmark`、`cross`、`gear`、`cog`、`broom`、`sparkle`、`sparkles`、`star`、`heart`、`bell`、`trash`、`pencil`、`magnifyingglass`、`paperclip`、`house`、`flame`、`rocket`、`lightning`、`bolt`、`globe`、`sun`、`moon`、`bookmark`、`thumbsup`、`smiley`、`emoji`、`lock`、`eye`、`cloud`、`hourglass`、`trophy`、`gift`、`camera`

## Vue 用法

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
- `registerIcons` / `getIconRegistry` / `getIcon` / `getExtendedIcon` / `resetIcons` /
  `resolveIcon` / `resolveComponentIcon`：全局注册表 API（语义逐条对齐官方）。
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

1. **主题图标接线**：官方 `defineTheme({icons, iconVariants, componentIcons})`；本波次 `defineTheme`
   未移植这些字段，Vue 版用 `provideIconThemeSource()` / `registerIcons()` 注入主题图标
   （官方 theme-* 包的图标注册表已作为纯数据导出：`neutralIconRegistry` 等）。
2. **上下文作用域**：官方 `IconDefaultSizeContext` 是 layer-scoped context；Layer **已移植**
   （`components/Layer`），但官方 `createLayerScopedContext` 的边界复位钩子未移植，
   Vue 版用普通 provide/inject（Teleport/Layer 场景的隔离待 Layer 落地）。
3. **注册表共享**：官方 `sharedForReact` 让同一 React 的多份 Core 共享注册表；Vue 版为模块级单例。
4. **ref**：官方 `ref` prop → Vue 组件实例的 `defineExpose({el})`。
5. **Composables 返回值**：`useIcon` / `useComponentIcon` / `useIconSize` 返回 computed ref
   （官方同步返回节点/尺寸）；`.value` 读取，主题切换可响应。
6. **类型面**：`IconProps` 未 `extends SVGAttributes`（Vue SFC 编译器无法解析外部 Omit 基类）；
   额外 SVG 属性运行时仍经 attrs 透传。
7. **iconBoxSizeStyles**：官方组件自有图标盒的样式（`iconBoxSizeStyles`）由槽所有者组件使用，
   `Icon.vue` 本身不渲染该形态；Vue 版导出尺寸常量 `iconSizeValues` 供其使用（parity:css 4 条 ⚠️）。
8. `icon` 完全缺省时官方 React 会抛错（渲染 undefined 元素）；Vue 版渲染空内容。

## 一致性

# Icon 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的 `src/Icon/` —— `Icon.tsx`（523 行）、`ComponentIcon.tsx`（71）、
  `useIcon.ts`（55）、`globalIconRegistry.tsx`（595）、`defaultIcons.tsx`（294）、
  `IconSize.stylex.ts`（86）、`IconDefaultSizeContext.ts`（28）、`index.ts`（141），共 **1793 行**，
  外加 `Icon.doc.mjs`、7 套官方主题的 `theme-<slug>/src/icons.tsx`、`lucide-react@1.78.0`（ISC）。
- Vue 实现：`packages/core/src/components/Icon/`（`Icon.vue` / `Icon.types.ts` / `registry.ts` /
  `IconDefaultSizeContext.ts` / `useIcon.ts` / `ComponentIcon.ts` / `renderIconSlot.ts` /
  `IconEntryRenderer.ts` / `Icon.fixtures.ts` / `Icon.test.ts` / `index.ts` / `README.md`）
  + 图标数据层 `packages/core/src/icons/`（`generated.ts` 自动生成 + `index.ts`）
  + 生成器 `scripts/gen-icons.mjs`。
- **结论：DOM ✅ / 样式 ✅（4 条 ⚠️ 已解释：`iconBoxSizeStyles` 不属 Icon 自身渲染）/ 行为 ✅**
- 覆盖：fixtures **65** 条；单元测试 **40** 例；官方图标 **59 个图形**（30 内置兜底 + 29 lucide），
  7 套主题 × 29 语义名映射一致；解析失败 **0**。

## 1. 图标总数与解析覆盖

| 来源 | 数量 | 解析方式 | 覆盖率 |
| --- | --- | --- | --- |
| 官方内置兜底 `defaultIcons.tsx` | **30**（29 个 `IconName` + 1 个 namespaced 键 `numberInput:stepperDown`） | TS AST 解析 `svgProps` / `solidSvgProps` / 每个 JSX `<svg>` 的属性与子元素（path/rect/circle） | **30/30** |
| 7 套官方主题 `theme-<slug>/src/icons.tsx` | 每套 **29** 个语义名（7×29 = 203 条映射） | TS AST 解析 import 的 lucide 组件名 + `<theme>IconRegistry` 映射表 | **203/203** |
| lucide-react@1.78.0 图形数据 | **29** 个唯一图形（7 套主题映射完全相同） | 解析主入口的 `export {X as Y} from './icons/<file>.mjs'`，再解析各模块的 `__iconData`（name/size/node/aliases） | **29/29** |
| **合计图形数据** | **59** 个 `IconGlyph`（30 + 29） | — | **100%** |
| 解析失败清单 | **0**（`iconGeneration.unparsed === []`） | `node scripts/gen-icons.mjs` 会打印并以退出码 1 报告 | — |

生成元信息（版本、sha256、来源清单）内嵌在 `packages/core/src/icons/generated.ts` 的
`iconGeneration` 中；文件 sha256 = `704e9530743176c141abe772421b442f256e5b819010bbb15447dea986ba6684`。

### 1.1 生成方式与幂等

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node scripts/gen-icons.mjs            # 生成（内容无变化时不改写文件）
node scripts/gen-icons.mjs --check    # 校验磁盘是否与生成结果一致（测试内已跑）
```

- 仅用 Node 内置模块 + 根依赖 `typescript@5.9`（`createRequire` 解析），**不执行官方 React 组件**、
  不新增依赖；输出不含时间戳/随机量 → **幂等**（连续运行 sha256 不变）。
- 主题图标的 SVG 属性按官方 `lucide-react` 的 `buildLucideIconNode` 语义静态复算：
  `xmlns / width=1em / height=1em / viewBox 0 0 24 24 / fill=none / stroke=currentColor /
  stroke-width=2 / stroke-linecap=round / stroke-linejoin=round / class="lucide lucide-<name> [aliases]" /
  aria-hidden="true"`，并剔除 React 的 `key`、保留 lucide `aliases` 类（例如
  `circle-check-big` → `lucide lucide-circle-check-big lucide-check-circle`）。

### 1.2 与官方默认图标对照表（29 个语义名）

| # | 语义名 | 官方内置兜底（`defaultIcons`） | 官方主题（neutral/butter/…，lucide） |
| --- | --- | --- | --- |
| 1 | `close` | stroke 1.5 双斜线 | `x` |
| 2 | `chevronDown` | stroke 1.5 下折线 | `chevron-down` |
| 3 | `chevronLeft` | stroke 1.5 左折线 | `chevron-left` |
| 4 | `chevronRight` | stroke 1.5 右折线 | `chevron-right` |
| 5 | `chevronsLeft` | stroke 1.5 双左折线 | `chevrons-left` |
| 6 | `chevronsRight` | stroke 1.5 双右折线 | `chevrons-right` |
| 7 | `check` | stroke 1.5 对勾 | `check` |
| 8 | `success` | **solid** 圆形对勾 | `circle-check-big`（aliases `check-circle`） |
| 9 | `error` | **solid** 圆形 × | `circle-x`（aliases `x-circle`） |
| 10 | `warning` | **solid** 三角感叹号 | `triangle-exclamation-point`（aliases `alert-triangle`、`triangle-alert`） |
| 11 | `info` | **solid** 圆形 i | `info` |
| 12 | `calendar` | stroke 1.5 日历 | `calendar` |
| 13 | `clock` | stroke 1.5 时钟 | `clock` |
| 14 | `externalLink` | stroke 1.5 外链箭头 | `external-link` |
| 15 | `menu` | stroke **2** 三横线 | `menu` |
| 16 | `moreHorizontal` | **solid** 三圆点 | `ellipsis`（aliases `more-horizontal`） |
| 17 | `search` | stroke 1.5 放大镜 | `search` |
| 18 | `upload` | stroke 1.5 上传托盘 | `upload` |
| 19 | `arrowUp` | stroke 1.5 上箭头 | `arrow-up` |
| 20 | `arrowDown` | stroke 1.5 下箭头 | `arrow-down` |
| 21 | `arrowsUpDown` | stroke 1.5 上下箭头 | `arrow-up-down` |
| 22 | `funnel` | stroke 1.5 漏斗 | `funnel`（aliases `filter`） |
| 23 | `eyeSlash` | stroke 1.5 划线眼 | `eye-off` |
| 24 | `viewColumns` | stroke 1.5 列视图 | `columns-2`（aliases `columns`） |
| 25 | `copy` | stroke 1.5 剪贴板 | `copy` |
| 26 | `checkDouble` | stroke 1.5 双对勾 | `check-check` |
| 27 | `wrench` | stroke 1.5 扳手 | `wrench` |
| 28 | `stop` | **solid** 圆角方块 | `square` |
| 29 | `microphone` | stroke 1.5 麦克风 | `mic` |

另有 1 个 namespaced 内置兜底键 `numberInput:stepperDown`（stroke 1.5 紧凑下折线），不在 `IconName` 联合中，
经 `getExtendedIcon` / `<Icon icon="numberInput:stepperDown" />` 解析。

## 2. 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
cd /Users/fengyuchen/Desktop/syntrofic-ui

node scripts/parity/parity-dom.mjs Icon
#   Icon（65 fixtures）… fixtures ✅ 65 / ❌ 0 · 组件 1/1 通过

node scripts/parity/parity-css.mjs Icon
#   keys 34 · ✅ 30 · ⚠️ 4 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/Icon/Icon.test.ts
#   40 passed

node scripts/gen-icons.mjs --check
#   ✔ 图标数据与磁盘一致（默认图标：30；lucide 图形：29；主题：7；每主题图标：29×7；解析失败：0）

node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json
#   Icon 相关 0 错误（唯一报错为并行代理的 Section/Section.test.ts 既有错误，非本范围）
```

### 2.1 官方向量核对（超出 parity fixtures 的部分）

parity:dom 的 React 侧未注册主题（官方 fixtures 走 `defaultIcons`），因此主题图标另行做**逐属性 + 归一化 DOM**
对照（脚本为一次性核对，结论如下）：

| 核对 | 方法 | 结果 |
| --- | --- | --- |
| 内置兜底 30 个图形的 svg 属性与子元素树 | 官方 `renderToStaticMarkup(<Icon icon={name}/>)` 的 `<svg>` vs 生成数据 | **30/30 完全一致** |
| 主题 29 个图形的 svg 属性与子元素树 | 官方注册 `neutralIconRegistry` 后 SSR vs 生成数据 | **29/29 完全一致**（含 lucide aliases 类） |
| 7 套主题映射 | `themeIconMappings` 两两比较 | **完全相同**（每套 29 条） |
| 主题图标整体 DOM（含 span/ARIA/尺寸/颜色） | React（`registerIcons(neutralIconRegistry)`）vs Vue（`provideIconThemeSource({icons: neutralIconRegistry})`），用 `scripts/parity/normalize.mjs` 归一化比较 | **87/87 用例一致**（29 图标名 + 4 尺寸 × 4 图标 + 20 颜色 × 2 图标 + 2 label 组合） |

## 3. DOM 契约

根元素（字符串模式，值为官方 SSR 对照）：

```html
<span aria-hidden="true" class="astryx-icon [内部 astryx-icon__wrapper]"
      data-size="md" data-color="inherit">
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
       stroke="currentColor" stroke-width="1.5" stroke-linecap="round"
       stroke-linejoin="round" width="1em" height="1em" aria-hidden="true">
    <path d="M6 6l12 12M6 18L18 6"></path>
  </svg>
</span>
```

- 稳定类名 `astryx-icon` + `data-size` / `data-color`（`themeProps('icon', {size, color})` 逐字符一致）。
- 内部类 `astryx-icon__wrapper` 只用于 span 专属规则（`display:inline-flex` 等），按契约 §3 内部类命名，
  parity-dom 归一化时忽略。
- ARIA：`label` 非空 → `role="img"` + `aria-label`，**不输出** `aria-hidden`；
  省略/空串 → `aria-hidden="true"`。调用方显式 `aria-hidden`/`role`/`aria-label` 最后展开、优先。
- `variant` 不写 DOM。
- 组件模式：根元素就是传入的 SVG 组件，Icon 把同样属性传给它（官方行为）。

## 4. 样式契约（L3）

`parity:css` 数据源 `docs/specs/css/Icon.json`；34 个 style key 中 30 ✅ / 4 ⚠️ / 0 ❌：

| style key | 声明 | Vue 实现 | 结果 |
| --- | --- | --- | --- |
| `root`（flexShrink 0） | 1 | `.astryx-icon` | ✅ |
| `span`（inline-flex / center / flexShrink） | 4 | `.astryx-icon__wrapper` | ✅ |
| `iconSizeStyles.{xsm,sm,md,lg}` | 2×4 | `width/height: var(--_icon-width/height, <rem>)` | ✅ |
| `registrySizeStyles.{xsm,sm,md,lg}` | 3×4 | 同上 + `font-size: min(--_icon-width, --_icon-height)` | ✅ |
| `colorStyles.*`（20 个） | 1×20 | `--color-icon-*` / `--color-accent` / `inherit` | ✅ |
| `iconBoxSizeStyles.{xsm,sm,md,lg}` | 3×4 | —（见 ⚠️） | ⚠️ |

### ⚠️ 明细：`iconBoxSizeStyles`

官方 `IconSize.stylex.ts` 同时导出 `iconBoxSizeStyles`（width/height/fontSize 的**明文 rem**），供
「组件自有的图标盒」（如 Button 内的图标容器）使用，**不由 `Icon` 组件渲染**。`Icon.vue` 只渲染
`iconSizeStyles` + `registrySizeStyles` 两种形态；Vue 版把明文 rem 作为 `iconSizeValues` 常量导出，
由槽所有者组件在自己的 SFC 中落为 CSS。因此 4 条 ⚠️ 是「style key 归属其它组件」而非值或实现偏差，
无 ❌、无多余属性。

### 尺寸 / 令牌说明

官方 Icon 尺寸**不使用 `--size-*` 令牌**：`IconSize.stylex.ts` 用明文 rem 作 fallback，主题在
`components.icon['size:sm']` 上写 `width`/`height`，由官方 `derivedVarRegistry`（`icon` 目标：
`width → --_icon-width`、`height → --_icon-height`，`replaces: true`）转成私有变量。Vue 版逐条照抄：

- `width: var(--_icon-width, 0.75rem | 1rem | 1.25rem | 1.5rem)`；
- `height: var(--_icon-height, …)`；
- 字符串模式额外 `font-size: min(var(--_icon-width, …), var(--_icon-height, …))`（1em 图稿跟随盒子）。

## 5. fixtures 覆盖

`Icon.fixtures.ts`（65 条，全部可 JSON 序列化）：

- 29 个语义图标名 + `numberInput:stepperDown` + 未注册 namespaced 键 + 未知名；
- `size` 4 个、`color` 20 个；
- ARIA 分支：有 label、空 label、调用方 `aria-hidden`/`role` 覆盖；
- `variant` 请求（验证不写 DOM）；
- `data-*` 透传、`className` / `style` 合并；
- 组合（size+color+label）。

组件模式（`icon` 传 SVG 组件）无法 JSON 序列化，不在 parity fixtures 内；由单元测试覆盖：

- 组件模式根元素 = 传入组件、稳定类/data/ARIA 透传、显式 aria 覆盖、`el` ref 指向 svg；
- 尺寸上下文（`IconDefaultSizeProvider` 继承 / 显式覆盖 / 默认 md、嵌套就近）；
- 注册表语义：主题图标、按名注册主题、全局覆盖、null 穿透、函数条目（size/variant）、
  `getIconRegistry` 快照（namespaced 键不暴露）、`getExtendedIcon` fallback、公开读取固定 `{size:'md'}`；
- `name` 兼容 prop（渲染 + 开发期告警去重）、`useIcon`、`renderIconSlot`、`ComponentIcon`
  （content 优先 / fallback / 主题槽函数）；
- 生成数据一致性（30 / 29 / 7 主题）与生成器幂等（`--check`）。

## 6. 已登记偏差

| # | 偏差 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | 主题图标不经 `defineTheme({icons, iconVariants, componentIcons})`，改用 `provideIconThemeSource()` / `registerIcons()` | 本波次 `defineTheme` 未移植这些字段（Theme 任务已登记裁剪） | 迁移时 `<Theme>` 的 icons 配置需改为 provide 或全局注册；解析语义（来源顺序/函数条目/variant 门控）已逐条对齐 |
| 2 | `IconDefaultSizeContext` 用普通 provide/inject，非官方 layer-scoped context | Layer 组件尚未移植 | 经 Teleport/Portal 的 Icon 可能错误继承外层默认尺寸/主题图标来源；Layer 落地后应替换为 layer-scoped 上下文 |
| 3 | 全局注册表为模块级单例（官方 `sharedForReact` 跨 React 副本共享） | Vue 无对应多副本共享需求 | 同一 JS realm 加载多份 `@syntrofic/core` 时注册表不共享；常规单副本无差异 |
| 4 | `ref` → 组件实例的 `defineExpose({el})`（官方为 forwardRef） | ADR-5 ref 转发映射 | 用法 `iconRef.value.el`；字符串模式指向 span 内 `<svg>`（与官方语义一致） |
| 5 | `useIcon` / `useComponentIcon` / `useIconSize` 返回 computed ref（官方同步返回值） | Vue 响应式语义；主题/上下文切换需响应 | 读取用 `.value` |
| 6 | `IconProps` 未 `extends SVGAttributes` | Vue 3.5 SFC 编译器无法解析外部 `Omit<SVGAttributes>` 基类来生成运行时 props（会阻塞 SSR/构建） | 运行时其余 SVG 属性仍经 attrs 透传且行为与官方一致；仅 TypeScript 类型面未穷举 |
| 7 | `iconBoxSizeStyles` 不在 `Icon.vue` 的 CSS 中，导出 `iconSizeValues` 常量 | 该样式归属「组件自有图标盒」，非 Icon 渲染形态 | parity:css 4 条 ⚠️（无 ❌）；槽所有者组件需自行落 CSS |
| 8 | `icon` 完全缺省时渲染空内容 | 官方 React 会抛错（渲染 undefined 元素） | 仅影响非法用法；合法用法无差异 |
| 9 | 主题图标数据/注册表从 core 的 Icon 模块导出（官方由 `theme-*` 包各自导出） | 本波次 Vue 主题包仅 vendor CSS，未移植主题 JS | 迁移时 `import {neutralIconRegistry} from '@syntrofic/core/Icon'`；主题包 JS 落地后可平移 |
| 10 | `xstyle` 接受普通 CSS 属性对象（官方 StyleX 样式） | ADR-5 全局偏差（Vue 无 StyleX 编译器） | 迁移时 StyleX 样式对象改普通对象 |

## 7. 未覆盖 / 后续

- L5 视觉截图对比（`parity:visual`，需 Playwright）未跑。
- 组件模式无法进入 `parity:dom` fixtures（props 不可 JSON 序列化），已由单测覆盖；
  Lead 如需 L2 覆盖，可扩展 harness 支持「组件 fixture 引用」。
- 主题图标的 parity:dom 未纳入 fixtures（React 侧需先注册主题）；已用 §2.1 的一次性归一化对照覆盖 87 例，
  后续可给 parity harness 增加 `registerIcons` 钩子后转成常驻 fixtures。
- Layer 落地后：把 `IconDefaultSizeContext` / `IconThemeSourceKey` 替换为 layer-scoped 上下文（偏差 2）。
- 官方 `Icon.test.tsx` 的点：`Icon.displayName`（Vue 以组件 `name: 'AstryxIcon'` 体现）、React 专属
  `renderIconSlot` 的 ReactNode 语义（Vue 用 VNodeChild，已单测）——无额外行为缺口。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。