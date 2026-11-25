# AvatarGroup（头像组）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/AvatarGroup/AvatarGroup.tsx)
> `src/AvatarGroup/AvatarGroup.tsx`（200 行）+ `AvatarGroup.doc.mjs` + `index.ts`。
> 一致性报告：[docs/parity/AvatarGroup.md](../../../../../docs/parity/AvatarGroup.md)。

以重叠排列显示多个头像，末尾可接一个溢出指示器。组合式 API：直接传 `Avatar` 子元素，
每个头像可携带自己的 props（状态点、点击、tooltip 等）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `AvatarGroup.vue` | SFC：模板 + `script setup` + 非 scoped `<style>`（`@layer astryx-base`） |
| `AvatarGroup.types.ts` | `AvatarGroupProps` |
| `AvatarGroup.fixtures.ts` | parity:dom 输入（15 条 fixtures） |
| `AvatarGroup.test.ts` | 14 个用例：SSR 结构 / 尺寸形状上下文 / 重叠 / roving tabindex / 键盘提示 |
| `index.ts` | 导出 `AvatarGroup`（含 `AvatarGroup.Overflow` 复合挂载）、`AvatarGroupOverflow`、`useAvatarGroup`、类型 |
| `AvatarGroupContext.ts` | `AvatarGroupContext` / `AvatarGroupContextValue` / `useAvatarGroup` |
| `AvatarGroupOverflow.vue` / `.types.ts` / `.fixtures.ts` / `.test.ts` / `.README.md` | 同目录子组件（官方 `src/AvatarGroup/AvatarGroupOverflow.tsx`） |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `children: ReactNode`（Avatar 列表，可选一个 Overflow） | **默认插槽** | 组不切片；由调用方决定可见数量 |
| `size?: AvatarSize`（默认 `md`） | `size` | 通过上下文覆盖每个子 Avatar 的 `size`（含默认值） |
| `shape?: AvatarShape`（默认 `circle`） | `shape` | 通过上下文覆盖子 Avatar 与 Overflow 的 `shape` |
| `aria-label` | attrs 透传 | 缺省 `t('@astryx.avatarGroup.label')` = `"Avatars"`（`AvatarGroup.generated` 英文回退）；调用方值优先 |
| `aria-describedby` | attrs 透传 | 与「键盘提示」id 合并 |
| `data-testid` / 原生事件 | attrs 透传 | |
| `ref?: React.Ref<HTMLDivElement>` | 模板 ref / `defineExpose({el})` | |
| `xstyle?: StyleXStyles` | `xstyle?: CSSProperties \| CSSProperties[]` | 合并进根内联样式 |

## DOM 契约

```html
<div role="group" aria-label="Avatars"
     class="astryx-avatar-group" data-size="md" data-shape="circle"
     style="--astryx-avatar-group-overlap:-9px">
  <!-- 每个 Avatar 也带 --astryx-avatar-group-overlap，从而在包裹组件内仍保持重叠 -->
</div>
```

- 根元素：`role="group"` + 稳定类 `astryx-avatar-group` + `data-size` + `data-shape`（默认值也输出）。
- 重叠量：`overlap = round(numericSize × 0.25)`（md 36 → 9px）；组根用
  `padding-inline-start: calc(-1 * var(--_avatar-group-overlap))` 把首个头像推回盒内。
- 只有在组内存在 **可交互** 头像（`[data-avatar-item]`，即渲染为 `<a>`/`<button>` 的
  Avatar 或带 `onClick` 的 Overflow）时，组才是单一 Tab 停靠点：
  - roving tabindex：只有当前停靠点 `tabindex="0"`，其余 `-1`；
  - `ArrowLeft/ArrowRight`（RTL 自动反向）、`Home`/`End` 移动焦点；
  - 渲染视觉隐藏的键盘提示（`"Use arrow keys to move between avatars"`）并通过
    `aria-describedby` 关联到组根；
  - 调用方的 `keydown` handler 先运行，`preventDefault()` 可取消内建导航。
- 纯静态组完全不可聚焦、没有提示。

## 示例

```vue
<script setup lang="ts">
import {AvatarGroup, AvatarGroupOverflow} from '@syntrofic/core/AvatarGroup';
import {Avatar} from '@syntrofic/core/Avatar';
</script>

<template>
  <AvatarGroup size="lg" shape="rounded">
    <Avatar src="/u/a.jpg" name="Alice" href="/u/a" />
    <Avatar src="/u/b.jpg" name="Bob" href="/u/b" />
    <AvatarGroupOverflow :count="users.length - 2" :on-click="showAll" />
  </AvatarGroup>

  <!-- 复合挂载写法（等价） -->
  <AvatarGroup size="lg">
    <Avatar name="Alice" />
    <AvatarGroup.Overflow :count="7" />
  </AvatarGroup>
</template>
```

## 偏差（详见 parity 报告）

1. **i18n**：已接线。`AvatarGroup.generated`（`@astryx.avatarGroup.label` / `.keyboardHint`）与 `AvatarGroupOverflow.generated`（`.overflow`，ICU `{count, number} more`）；无 Provider 时英文回退。
2. **`useListFocus`**：仅移植 AvatarGroup 用到的子集（横向方向键 + Home/End + roving
   tabindex + focus 同步）；caret guard、`boundarySelector`、Escape 等未使用分支未移植。
3. **复合挂载**：官方无静态子组件属性；Vue 版按契约额外提供 `AvatarGroup.Overflow`。
