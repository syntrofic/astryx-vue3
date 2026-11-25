# AvatarGroupOverflow（头像组溢出指示器）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/AvatarGroup/AvatarGroupOverflow.tsx)
> `src/AvatarGroup/AvatarGroupOverflow.tsx`（245 行）+ `AvatarGroupOverflow.doc.mjs` + `src/AvatarGroup/index.ts`。
> 一致性报告：[docs/parity/AvatarGroupOverflow.md](../../../../../docs/parity/AvatarGroupOverflow.md)。

`AvatarGroup` 末尾的 "+N" 溢出指示器。短计数（`+5`）是圆形，长计数（`+4912`）在
`padding-inline` 作用下长成胶囊；提供 `onClick` 时渲染为可聚焦按钮。

## 文件

| 文件 | 内容 |
| --- | --- |
| `AvatarGroupOverflow.vue` | SFC（与 AvatarGroup 同目录，匹配官方 `src/AvatarGroup/` 布局） |
| `AvatarGroupOverflow.types.ts` | `AvatarGroupOverflowProps` |
| `AvatarGroupOverflow.fixtures.ts` | parity:dom 输入（7 条 fixtures） |
| `AvatarGroupOverflow.test.ts` | 9 个用例：span/button 分支 / count clamp / 组上下文 / ARIA |
| `index.ts`（AvatarGroup 目录） | 导出 `AvatarGroupOverflow` 与类型 |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `count: number` | `count` | 默认 `+N` 文案与无障碍标签；负数 clamp 到 0 |
| `children?: ReactNode` | **默认插槽** | 自定义计数文本（如 `12+`）；`count` 仍决定 aria-label |
| `onClick?: () => void` | `onClick` prop（或 `@click`） | 提供后渲染 `<button type="button">` + `[data-avatar-item]` + pressable 标记 |
| `aria-label` | attrs 透传 | 覆盖默认 `t('@astryx.avatarGroup.overflow', {count})` = `"{count, number} more"`（按 locale 格式化数字） |
| `ref?: React.Ref<HTMLElement>` | 模板 ref / `defineExpose({el})` | |
| `className` / `style` / `data-*` | attrs 透传 | |
| `xstyle?: StyleXStyles` | `xstyle?: CSSProperties \| CSSProperties[]` | |

## 尺寸 / 形状

- 未在 `AvatarGroup` 内时使用默认 `md` / `circle`；组内继承组的 `size`/`shape`/`overlap`。
- `min-width` / `height` = 头像尺寸 + 2 × 2px 边框（md 36 → 40px），与相邻头像同高；
- 字号 `max(var(--text-supporting-size), size × 0.35)`（不低于 12px 可读下限）；
- 形状通过共享的 `--_avatar-radius` 变量与组保持一致。

## DOM 契约

```html
<!-- 静态（无 onClick） -->
<span role="img" aria-label="2 more" class="astryx-avatar-group-overflow"
      data-size="md" data-shape="circle"
      style="--astryx-avatar-group-overflow-min-width:40px;--astryx-avatar-group-overflow-height:40px;--astryx-avatar-group-overflow-font-size:max(var(--text-supporting-size), 12.6px);--astryx-avatar-group-overlap:0px;">+2</span>

<!-- 可交互（有 onClick） -->
<button type="button" aria-label="2 more" data-avatar-item data-astryx-pressable
        class="astryx-avatar-group-overflow astryx-avatar-group-overflow--button" ...>+2</button>
```

## 示例

```vue
<script setup lang="ts">
import {AvatarGroup, AvatarGroupOverflow} from '@syntrofic/core/AvatarGroup';
import {Avatar} from '@syntrofic/core/Avatar';

const users = ['Alice', 'Bob', 'Carol', 'Dave', 'Eve'];
</script>

<template>
  <AvatarGroup size="lg">
    <Avatar v-for="name in users.slice(0, 2)" :key="name" :name="name" />
    <AvatarGroupOverflow :count="users.length - 2" @click="showAll" />
  </AvatarGroup>

  <!-- 自定义计数文本 -->
  <AvatarGroup>
    <Avatar name="Alice" />
    <AvatarGroupOverflow :count="12">12+</AvatarGroupOverflow>
  </AvatarGroup>
</template>
```

## 偏差

- **按压动画**：官方通过 `interactionOverlayStyles` 的 `--_press-paint` + 动画实现触摸
  按压淡出；Vue 版用等价的 hover/press `background-image` 层（同色值），未移植
  `--astryx-press-alpha` 动画时间线（pressFeedback 控制器仍会写 `data-astryx-press`）。
- 官方 `focusOutlineProps` 键盘焦点环以 `outline-*` 令牌照抄（AvatarGroup 的 css-spec
  允许这些声明）。
