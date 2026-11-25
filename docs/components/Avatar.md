# Avatar

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Content / Avatar · 官方源码 `Avatar`（1470 行）

Displays a user avatar with image, initials fallback, and optional status indicator.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `src` | `string` |  | `` | Primary image source URL. |
| `fallbackSrc` | `string` |  | `` | Fallback image when primary fails. |
| `name` | `string` |  | `` | User name for initials and alt text. |
| `alt` | `string` |  | `` | Alt text (falls back to name). |
| `size` | `'xsm' \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 16 \| 20 \| 24 \| 32 \| 36 \| 40 \| 48 \| 60 \| 64 \| 72 \| 96 \| 128 \| 144 \| 180` |  | `'md'` | Avatar size: named sizes are 'xsm' (20px), 'sm' (24px), 'md' (36px), 'lg' (48px), and 'xl' (128px); numeric sizes must be one of the pixel values listed in the type. Inside an AvatarGroup, the group's size always overrides this prop, including when the group uses its default size. |
| `shape` | `'circle' \| 'rounded' \| 'square'` |  | `'circle'` | Shape variant of the avatar. 'circle' (default) stays fully round. 'rounded' uses the element radius token so it matches UI corner rounding and can be set globally via theme. 'square' has no radius. Status dot positioning adapts automatically: 4-o'clock on circle, bottom-right corner on rounded/square. |
| `status` | `ReactNode` |  | `` | Corner content for status indicators. AvatarStatusDot reports its `label` to the avatar, which composes it into the accessible name (e.g. "Jane Doe, Online") so screen readers announce the status. Reporting goes through context, so it still works when the dot sits inside a wrapper component of your own. |
| `tooltip` | `string \| boolean` |  | `true` | Tooltip shown on hover and keyboard focus. Omitted or true shows the avatar's name; a string shows that text instead; false shows no tooltip. Not auto-disabled when wrapped in your own Tooltip/HoverCard. Set tooltip={false} if you supply your own overlay. No tooltip is shown when tooltip is true/omitted and there is no name. |
| `href` | `string` |  | `` | When set, the avatar renders as an interactive link (`<a>` or a custom link component) pointing here. This follows the same element-swap rule as Button. Requires a meaningful accessible name via `alt` or `name`: an interactive avatar without one warns in development. Inside an AvatarGroup, interactive avatars share a single Tab stop and are reached with arrow keys. |
| `as` | `ElementType` |  | `` | Custom link component used when `href` is set (e.g. `next/link`). Overrides the provider-level LinkProvider default. Only applies with `href`. |
| `target` | `string` |  | `` | Link target attribute. Only applies with `href`. |
| `rel` | `string` |  | `` | Link rel attribute. Only applies with `href`. |
| `onClick` | `(e: MouseEvent) => void` |  | `` | Click handler. When set without `href`, the avatar renders as a focusable `<button type="button">`. Requires a meaningful accessible name via `alt` or `name`: an interactive avatar without one warns in development. |

**关键词**：`avatar`、`profile`、`user`、`photo`、`thumbnail`、`initials`、`gravatar`、`pfp`、`userpic`

## Vue 用法

# Avatar（头像）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Avatar/Avatar.tsx)
> `src/Avatar/Avatar.tsx`（965 行）+ `Avatar.doc.mjs` + `index.ts`。
> 一致性报告：[docs/parity/Avatar.md](../../../../../docs/parity/Avatar.md)。

用照片、姓名首字母或默认人形图标表示一个人或团队。回退链：
**`src` → `fallbackSrc` → 姓名首字母 → 默认图标**。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Avatar.vue` | SFC：模板 + `script setup` + 非 scoped `<style>`（`@layer astryx-base`） |
| `Avatar.types.ts` | `AvatarProps` / `AvatarSize` / `AvatarShape` + `resolveSize()` |
| `Avatar.fixtures.ts` | parity:dom 输入（31 条 fixtures） |
| `Avatar.test.ts` | 23 个用例：SSR 结构 / 回退链 / 元素切换 / 可访问名 / tooltip |
| `index.ts` | 导出 `Avatar`（含 `Avatar.StatusDot` 复合挂载）、`AvatarStatusDot`、类型、`resolveSize` |
| `AvatarStatusDot.vue` / `.types.ts` / `.fixtures.ts` / `.test.ts` / `.README.md` | 同目录子组件（官方 `src/Avatar/AvatarStatusDot.tsx`） |
| `Avatar.context.ts` | `AvatarSizeContext` / `AvatarStatusLabelContext`（子组件上下文） |
| `initials.ts` | 官方纯函数：`getInitials` / `firstCharacter` / `cssString` / 可访问名合成 |
| `AvatarTooltip.vue` | 内置名称 tooltip 的最小实现（Tooltip/Layer 子系统已移植，本组件尚未接线；见偏差） |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `src` / `fallbackSrc` / `name` / `alt` | 同名 props | 回退链；`alt` 优先作为可访问名 |
| `size?: AvatarSize`（默认 `md`） | `size` | 命名档位或数值；反射 `data-size`（默认值也输出） |
| `shape?: 'circle' \| 'rounded' \| 'square'`（默认 `circle`） | `shape` | 反射 `data-shape`；形状通过共享 `--_avatar-radius` 变量落地 |
| `status?: ReactNode` | **`#status` 具名插槽** | 通常放 `<AvatarStatusDot>`；其 `label` 合成进可访问名 |
| `tooltip?: string \| boolean`（默认 `true`） | `tooltip` | 名称 tooltip；`false` 关闭；自定义字符串接入 `aria-describedby` |
| `href` / `as` / `target` / `rel` | 同名 props | `href` → `<a>`（或自定义 LinkComponent） |
| `onClick` | `onClick` prop（或 `@click`） | 无 `href` 且有 `onClick` → `<button type="button">` |
| `ref?: React.Ref<HTMLDivElement>` | 模板 ref / `defineExpose({el})` | 组件是多根 Fragment（tooltip 哨兵），请用暴露的 `el` |
| `className` / `style` / `id` / `aria-*` / `data-*` / 原生事件 | attrs 透传 | `inheritAttrs: false`，内部按键序合并（ADR-5） |
| `xstyle?: StyleXStyles` | `xstyle?: CSSProperties \| CSSProperties[]` | 合并进根内联样式，调用方 `style` 最后覆盖 |
| `AvatarStatusDot`（同目录具名导出） | 具名导出 + **`Avatar.StatusDot`** | 两种写法都可用 |

## DOM 契约（与官方逐字符一致）

```html
<!-- name="John Doe" -->
<div
  role="img" aria-label="John Doe" tabindex="0"
  class="astryx-avatar"
  data-size="md" data-shape="circle"
  style="--astryx-avatar-width:36px;--astryx-avatar-height:36px">
  <div class="astryx-avatar__content">
    <div class="astryx-avatar-fallback" data-size="md"
         style="--astryx-avatar-font-size:14.4px;--astryx-avatar-initials:&quot;JD&quot;;--astryx-avatar-initials-alt:&quot;JD&quot; / &quot;&quot;;"></div>
  </div>
  <!-- status slot → <div class="astryx-avatar__status astryx-avatar__status--circle"> -->
</div>
<template></template>
```

- 根元素：稳定类 `astryx-avatar` + `data-size` + `data-shape`（默认值也输出）。
- 有可访问名 → `role="img"` + `aria-label`；否则 `role="presentation"` + `aria-hidden="true"`。
- 有名称 tooltip 时静态根 `tabindex="0"`；组内由 `AvatarGroup` 统一 roving tabindex。
- 官方 `useTooltip` 在 SSR 输出 `<template>` 哨兵；Vue 版同样输出（L2 契约）。
- 首字母、字号、状态点位置、头像尺寸都是官方的「类规则 + 内联变量」形态（ADR-4）。

## 行为

- **首字母**：取首/末单词中第一个字母、数字或 emoji（跳过前导标点；`Intl.Segmenter` 感知 grapheme）；无首字母时显示默认人形图标。
- **图片失败回退**：记录失败的具体 URL（不是布尔），因此换 `src` 会重新尝试加载。
- **可访问名**：`alt || name`，与状态点 `label` 合成 `"Jane Doe, Online"`；状态点可通过上下文在任意包裹深度上报。
- **元素切换**：`href` → 链接；否则 `onClick` → `<button>`；否则静态 `<div>`。交互根带 `[data-avatar-item]` 供组 roving focus 使用。
- **开发期告警**：可交互头像没有 `alt`/`name`（也没有调用方 `aria-label(ledby)`）时告警。

## 示例

```vue
<script setup lang="ts">
import {Avatar, AvatarStatusDot} from '@syntrofic/core/Avatar';
</script>

<template>
  <Avatar src="/users/john.jpg" name="John Doe" />
  <Avatar name="Jane Smith" size="xl" />
  <Avatar name="Jane Doe" size="lg">
    <template #status>
      <AvatarStatusDot variant="success" label="Online" />
    </template>
  </Avatar>
  <!-- 复合挂载写法（等价） -->
  <Avatar name="Jane Doe">
    <template #status>
      <Avatar.StatusDot variant="neutral" label="Away" />
    </template>
  </Avatar>
  <Avatar name="John Doe" href="/users/john" />
  <Avatar name="John Doe" :on-click="openProfile" />
</template>
```

## 偏差（详见 parity 报告）

1. **Tooltip**：`Tooltip` / `Layer` 子系统**已移植**（`components/Tooltip`、`components/Layer`），但 Avatar 尚未接线，
   `AvatarTooltip.vue` 仍是 hover/focus + above 定位的最小等价实现（表面样式内联、非官方视觉；`<template>` 哨兵与官方 SSR 一致）。
   视觉隐藏提示/触摸语义未覆盖，接线后删除该文件。
2. **i18n runtime**：i18n 子系统**已移植**（`src/i18n` + `InternationalizationProvider`）；Avatar 仍内联官方英文文案
   `"{name}, {status}"`（TEMP-PENDING 接线）。
3. **键盘焦点环**：官方来自共享 `focusOutlineProps`，但当前 Avatar 的 css-spec 未收录 `utils.json` 导入（提取器在 Avatar↔AvatarGroup 环形依赖处停止记录），CSS 里写 `outline-*` 会被 L3 记为多余属性；Vue 版改为客户端内联等值 outline（`:focus-visible` 时写入、失焦清除）。
4. **`AvatarStatusDot` 挂载**：官方无静态子组件属性；Vue 版按契约额外提供 `Avatar.StatusDot`（不改变具名导出）。

## 一致性

# Avatar 一致性报告

- 官方来源：`.reference/.../@astryxdesign/core/src/Avatar/Avatar.tsx`（965 行）+ `src/Avatar/index.ts` + `Avatar.doc.mjs`
- Vue 实现：`packages/core/src/components/Avatar/`
- 结论：**DOM ✅（SSR）/ 样式 ✅（无 ❌；6 条已批准 ⚠️）/ 行为 ✅（tooltip 为占位投影，见偏差）**
- 覆盖：fixtures 30 条；variants：回退链 7 形态（无 name / name / 单单词 / 标点 / emoji / 多空白 / 仅 alt）、src 与 fallbackSrc 分支、命名尺寸 5 值 + 数值尺寸 3 值、shape 3 值（含默认）、tooltip 开关、href/href+target+rel、调用方 ARIA/`data-testid`
- 验收（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs Avatar AvatarStatusDot` → fixtures 39/39 ✅（Avatar 30 + AvatarStatusDot 9）
  - `node scripts/parity/parity-css.mjs Avatar` → keys 25 · ✅ 19 · ⚠️ 6 · ❌ 0 · 多余属性 0 · `@layer astryx-base` ✅
  - `node_modules/.bin/vitest run packages/core/src/components/Avatar` → 33/33 ✅（Avatar 23 + AvatarStatusDot 10）
  - `node scripts/audit-contract.mjs` → Avatar/AvatarGroup 无阻塞项

## DOM 一致性（SSR）

```html
<!-- name="John Doe" -->
<div role="img" aria-label="John Doe" tabindex="0" class="astryx-avatar"
     data-size="md" data-shape="circle"
     style="--astryx-avatar-width:36px;--astryx-avatar-height:36px">
  <div class="astryx-avatar__content">
    <div class="astryx-avatar-fallback" data-size="md"
         style="--astryx-avatar-font-size:14.4px;--astryx-avatar-initials:&quot;JD&quot;;--astryx-avatar-initials-alt:&quot;JD&quot; / &quot;&quot;;"></div>
  </div>
</div>
<template></template>
```

逐项对齐：
- 根：稳定类 `astryx-avatar` + `data-size` + `data-shape`（默认值也输出）✅
- 语义：有可访问名 → `role="img"` + `aria-label`；否则 `role="presentation"` + `aria-hidden="true"` ✅
- tooltip 关闭/组内不输出 `tabindex`；有名称 tooltip 时静态根 `tabindex="0"` ✅
- 官方 `useTooltip` 的 SSR `<template>` 哨兵 ✅（同一位置、每头像一个）
- 图片：`<img src alt="">`（React 19 的 `<link rel=preload>` 由 L2 归一化忽略）✅
- 状态点容器：`position:absolute` 包裹层；圆形用 `bottom/inset-inline-end` 动态变量（`size × 0.14644660940672627`）+ `translate(50%,50%)`，方形/圆角用角定位 `translate(25%,25%)` ✅
- 元素切换：`href` → `<a href>`；`onClick` → `<button type="button">`（fixtures 不含函数，单测覆盖）✅
- 调用方 `role`/`aria-*`/`data-*` 覆盖派生值 ✅

## 样式一致性（L3）

| style key | 判定 | 说明 |
| --- | --- | --- |
| `circle` / `rounded` / `square` | ✅ | `--_avatar-radius`（theme 变量） |
| `wrapper` / `content` / `image` / `fallback` / `status` / `interactive` | ✅ | 逐条声明照抄；`interactive` 含 `cursor` 的 disabled 分支 |
| `loneFallback` | ✅ | `color` 默认 + `@media (forced-colors: active)` `currentColor` |
| `ring` / `groupStyles.overlap` / `groupDynamicStyles.overlap` | ✅ | 组内环与负 margin |
| `Avatar.dynamicStyles.size` / `fontSize` / `statusPositionCircle` | ⚠️ | ADR-4 已批准「类 + 内联变量」形态 |
| `initials` | ⚠️ | 官方动态 `content` 在 spec 中被提取为 `[object Object]`（提取器对动态样式中的条件对象未展开）；实现与官方同形（`content: var(--astryx-avatar-initials)` + `@supports` 变量） |
| `AvatarStatusDot.*`（dot/success/neutral/error/icon/size/iconSize） | ✅ / ⚠️ | 见 [AvatarStatusDot.md](AvatarStatusDot.md) |

## 已登记偏差

1. **内置 Tooltip（行为）**：官方 `useTooltip({placement:'above'})` 基于 Layer（portal + CSS anchor positioning + 触摸/焦点触发 + hoverable）；Tooltip/Layer 尚未移植。Vue 版 `AvatarTooltip.vue` 是最小投影：hover/focus 显示、Escape/滚动/缩放隐藏、above 定位、`role="tooltip"`；**表面样式为内联占位**（不写 SFC 样式块，避免污染 Avatar 的 L3 spec）。官方 tooltip 的触摸长按、aria-describedby 之外的可访问性细节、视觉主题未覆盖。
2. **i18n runtime（文案）**：`useComponentTranslator` 未移植，`@astryx.avatar.nameWithStatus` 内联官方英文目录默认值 `"{name}, {status}"`；自定义 locale 不生效。
3. **键盘焦点环（样式实现位置）**：官方 `focusOutlineProps.focusVisible(...)` 的声明来自共享 `utils/focusOutline.stylex.ts`，但当前 `docs/specs/css/Avatar.json` 的 `importedStyleModules` 只含 `theme.json`（提取器在 Avatar→AvatarGroup 环形依赖处停止记录导入），若在 SFC 写 `outline-*` 会被 L3 记为「多余属性」。Vue 版改为客户端在 `:focus-visible` 时写入等值内联 outline（tokens 不变、blur 恢复原值），视觉与可访问性等价；spec 修复后可改回纯 CSS。
4. **`Avatar.StatusDot` 复合挂载**：官方组件无静态子组件属性；Vue 版按 docs/02 契约额外挂载（不改动具名导出）。
5. **`status`/`icon` 的 ReactNode prop**：Vue 版分别为 `#status` 具名插槽 / 默认插槽（ADR-5）。

## 未覆盖/后续

- **parity:dom 限制**：fixtures harness 只把 `slots.default` 传给 React 侧的 children，不支持节点型 prop/具名插槽，因此：
  - `status={<AvatarStatusDot label>}` 的可访问名合成（"Jane Doe, Online"）不在 L2 中，改由 `Avatar.test.ts`（真实组件插槽）覆盖；
  - 自定义 tooltip 字符串的 `aria-describedby` 指向框架生成 id（React `_R_*` vs Vue `v-*`），L2 只归一化文档内 id，故不入 fixtures、由单测覆盖；
  - `onClick` / `as`（函数/组件）不可 JSON 序列化，按钮分支与自定义链接组件由单测覆盖。
- **图片加载失败回退**、**tooltip 显隐**属客户端行为，由 jsdom 单测覆盖；`AvatarStatusDot` 的 medium/large 尺寸档位通过 `<Avatar size>` 组合单测覆盖。
- 虚拟化/测量类行为：无。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。