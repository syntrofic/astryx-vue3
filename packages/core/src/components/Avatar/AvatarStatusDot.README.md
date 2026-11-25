# AvatarStatusDot（头像状态点）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Avatar/AvatarStatusDot.tsx)
> `src/Avatar/AvatarStatusDot.tsx`（381 行）+ `AvatarStatusDot.doc.mjs` + `src/Avatar/index.ts`。
> 一致性报告：[docs/parity/AvatarStatusDot.md](../../../../../docs/parity/AvatarStatusDot.md)。

随父级 `Avatar` 尺寸自动缩放的状态指示点。每个 variant 把颜色与独特形状配对，
状态不只靠颜色传达（WCAG 2.1 SC 1.4.1）：
`success` 实心点、`neutral` 圆环、`error` 点 + 横杠。

## 文件

| 文件 | 内容 |
| --- | --- |
| `AvatarStatusDot.vue` | SFC（与 Avatar 同目录，匹配官方 `src/Avatar/` 布局） |
| `AvatarStatusDot.types.ts` | `AvatarStatusDotProps` / `AvatarStatusDotVariant` |
| `AvatarStatusDot.fixtures.ts` | parity:dom 输入（9 条 fixtures） |
| `AvatarStatusDot.test.ts` | 10 个用例：variant glyph / 尺寸分档 / icon 插槽 / 可访问名上报 |
| `index.ts`（Avatar 目录） | 导出 `AvatarStatusDot` 与类型、`AvatarStatusDotVariantMap` |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `variant?: 'success' \| 'neutral' \| 'error'`（默认 `success`） | `variant` | 反射 `data-variant`；主题可覆写 |
| `label?: string` | `label` | 独立使用时 `role="img"` + `aria-label`；在 Avatar 内合成进头像可访问名 |
| `icon?: ReactNode` | **默认插槽** | 渲染的 icon 替换内置 glyph；最小档位（头像 ≤36px）不渲染 icon |
| `ref?: React.Ref<HTMLDivElement>` | 模板 ref / `defineExpose({el})` | |
| `className` / `style` / `aria-*` / `data-*` | attrs 透传 | 调用方 `role`/`aria-label` 在 `label` 之后覆盖 |
| `xstyle?: StyleXStyles` | `xstyle?: CSSProperties \| CSSProperties[]` | |

`AvatarStatusDotVariantMap` 在 `@syntrofic/core/Avatar` 模块中声明，可用 TypeScript
module augmentation 增加自定义 variant（自定义 variant 不渲染内置形状/颜色，主题需
自行提供填充色与非颜色标记）。

## 尺寸分档（官方常量，逐条照抄）

| 头像尺寸 | 档位 | 点 | 边框 | 图标 | 内域 | glyph 描边 |
| --- | --- | --- | --- | --- | --- | --- |
| ≤ 36px | small | 10px | 1px | — | 8px | 1px |
| 40–72px | medium | 20px | 2px | 12px | 16px | 1.5px |
| ≥ 96px | large | 32px | 4px | 18px | 24px | 2px |

## DOM 契约

```html
<!-- Avatar size="lg" + <AvatarStatusDot variant="neutral" label="Away"> -->
<div role="img" aria-label="Away" class="astryx-avatar-status-dot" data-variant="neutral"
     style="--astryx-avatar-status-dot-width:20px;--astryx-avatar-status-dot-height:20px;--astryx-avatar-status-dot-border-width:2px">
  <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none"
       class="astryx-avatar-status-dot-glyph" data-shape="ring">
    <circle cx="8" cy="8" r="7.25" fill="none" stroke="currentColor" stroke-width="1.5"></circle>
  </svg>
</div>
```

## 使用

```vue
<script setup lang="ts">
import {Avatar, AvatarStatusDot} from '@syntrofic/core/Avatar';
</script>

<template>
  <Avatar name="John Doe" size="lg">
    <template #status>
      <AvatarStatusDot variant="success" label="Online" />
    </template>
  </Avatar>

  <!-- 自定义图标（大尺寸才渲染，会替换内置 glyph） -->
  <Avatar name="Jane Smith" size="xl">
    <template #status>
      <AvatarStatusDot variant="success" label="Verified">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" />
        </svg>
      </AvatarStatusDot>
    </template>
  </Avatar>
</template>
```

## 偏差

- 官方 `icon`（ReactNode prop）→ Vue 默认插槽（ADR-5 的 props/slots 映射）。
- `AvatarStatusLabelContext` 在 Vue 版用 `shallowReactive` 盒子 + `watch` 上报 label；
  语义与官方「commit 阶段写 ref」等价（上报后头像重算可访问名），无 SSR 差异。
