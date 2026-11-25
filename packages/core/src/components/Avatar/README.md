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

1. **键盘焦点环**：官方来自共享 `focusOutlineProps`，但当前 Avatar 的 css-spec 未收录 `utils.json` 导入（提取器在 Avatar↔AvatarGroup 环形依赖处停止记录），CSS 里写 `outline-*` 会被 L3 记为多余属性；Vue 版改为客户端内联等值 outline（`:focus-visible` 时写入、失焦清除）。
2. **`AvatarStatusDot` 挂载**：官方无静态子组件属性；Vue 版按契约额外提供 `Avatar.StatusDot`（不改变具名导出）。
