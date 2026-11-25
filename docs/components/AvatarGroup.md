# Avatar Group

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Content / Avatar · 官方源码 `AvatarGroup`（495 行）

Stacked avatar display with overlapping layout and optional overflow indicator. Children are Avatar elements.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` | ✅ | `` | Avatar children, optionally followed by one AvatarGroupOverflow. Consumers handle slicing to the desired visible count. |
| `size` | `'xsm' \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 16 \| 20 \| 24 \| 32 \| 36 \| 40 \| 48 \| 60 \| 64 \| 72 \| 96 \| 128 \| 144 \| 180` |  | `'md'` | Size applied to all avatars: named sizes are 'xsm' (20px), 'sm' (24px), 'md' (36px), 'lg' (48px), and 'xl' (128px); numeric sizes must be one of the pixel values listed in the type. The group's size always overrides each child Avatar's size, including when the group uses its default size. |
| `shape` | `'circle' \| 'rounded' \| 'square'` |  | `'circle'` | Shape applied to all avatars via context, overriding each avatar's own shape prop. Also applied to AvatarGroupOverflow's "+N" indicator. |
| `ref` | `React.Ref<HTMLDivElement>` |  | `` | Ref forwarded to the root element. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization. |
| `data-testid` | `string` |  | `` | Test selector for automated testing frameworks. |

**关键词**：`avatar`、`group`、`facepile`、`stack`、`overlap`、`participants`、`assignees`、`members`、`team`

## Vue 用法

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

## 一致性

# AvatarGroup 一致性报告

- 官方来源：`.reference/.../@astryxdesign/core/src/AvatarGroup/AvatarGroup.tsx`（200 行）+ `AvatarGroup.doc.mjs` + `src/AvatarGroup/index.ts`
- Vue 实现：`packages/core/src/components/AvatarGroup/`
- 结论：**DOM ✅（SSR）/ 样式 ✅（无 ❌；2 条 ADR-4 ⚠️）/ 行为 ✅（useListFocus 子集 + i18n 已接线，见偏差）**
- 覆盖：fixtures 15 条；variants：size 5 命名 + 1 数值、shape 3 值（含默认）、空组/单子/多子、`aria-label`/`aria-describedby` 覆盖、`data-testid`
- 验收（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs AvatarGroup AvatarGroupOverflow` → fixtures 22/22 ✅（AvatarGroup 15 + Overflow 7）
  - `node scripts/parity/parity-css.mjs AvatarGroup` → keys 8 · ✅ 6 · ⚠️ 2 · ❌ 0 · 多余属性 0 · `@layer astryx-base` ✅
  - `node_modules/.bin/vitest run packages/core/src/components/AvatarGroup` → 23/23 ✅（AvatarGroup 14 + Overflow 9）

## DOM 一致性（SSR）

```html
<div role="group" aria-label="Avatars" class="astryx-avatar-group"
     data-size="md" data-shape="circle" style="--astryx-avatar-group-overlap:-9px">
  <!-- children -->
</div>
```

逐项对齐：
- 根：`role="group"` + 稳定类 `astryx-avatar-group` + `data-size` + `data-shape`（默认值也输出）✅
- 重叠：`overlap = Math.round(numericSize × 0.25)`（xsm 20→5、sm 24→6、md 36→9、lg 48→12、xl 128→32、64→16），根内联 `--astryx-avatar-group-overlap:-Npx`；组根与每个成员都写该变量（成员在 HoverCard/Tooltip 包裹下仍重叠）✅
- `aria-label` 默认 `t('@astryx.avatarGroup.label')` = `"Avatars"`（`AvatarGroup.generated` 英文回退），调用方值优先；`aria-describedby` 与键盘提示（`@astryx.avatarGroup.keyboardHint`）id 合并 ✅
- 空组不渲染键盘提示、静态组不产生 tab 停靠点 ✅
- 组尺寸/形状通过上下文覆盖子 Avatar（含默认值），子元素 `data-size`/内联尺寸/重叠变量随之改变 ✅（单测覆盖）

## 样式一致性（L3）

| style key | 判定 | 说明 |
| --- | --- | --- |
| `root` | ✅ | `inline-flex` + `align-items` + `padding-inline-start: calc(-1 * var(--_avatar-group-overlap))` + `:empty → 0` |
| `AvatarGroup.dynamicStyles.overlap` | ✅ | `--_avatar-group-overlap`（内联变量在类规则中映射为局部变量） |
| `base` / `button` / `AvatarGroupOverflow.styles.overlap` | ✅ | 见 [AvatarGroupOverflow.md](AvatarGroupOverflow.md) |
| `size` / `fontSize` | ⚠️ | ADR-4 已批准「类 + 内联变量」形态（min-width/height/font-size） |

## 行为

- **单一 Tab 停靠点 + roving tabindex**（WAI-ARIA APG）：组内存在 `[data-avatar-item]`
  （可交互 Avatar / 带 onClick 的 Overflow）时，只有当前停靠点 `tabindex="0"`，其余 `-1`；
  `ArrowLeft/Right`（RTL 自动反向）、`Home`/`End` 移动焦点；`focusin` 同步停靠点。
- **键盘提示**：交互组渲染视觉隐藏文本 `"Use arrow keys to move between avatars"`，
  并通过 `aria-describedby` 关联到组根（`useId` 生成 id，L2 按文档顺序归一化）。
- **调用方 keydown 优先**：消费者 handler 先运行，`preventDefault()` 取消内建导航
  （等价官方 `composeEventHandlers(onKeyDown, handleKeyDown)`）。
- 纯静态组不可聚焦、无提示。

## 关于「max 显示数」

官方 `@astryxdesign/core@0.7.17` 的 `AvatarGroupProps` **没有 `max` 属性**：组只渲染传入的
children，绝不自动切片；「最大显示数」由调用方 `slice` + `AvatarGroupOverflow` 的 `count`
组合实现（官方 doc.mjs 明示）。Vue 版保持同一 API，未新增 `max`（新增会改变官方契约）。

## 已登记偏差

1. **`useListFocus`**：官方 hook（890 行）仅移植 AvatarGroup 用到的子集——横向方向键 +
   Home/End + roving tabindex + focus 同步 + RTL 自动检测；未移植：caret guard、
   `boundarySelector`（嵌套列表）、`wrap/onEscape/hasPaging/focusItem` 等未使用分支。
   对 AvatarGroup 的可观察行为等价（单测覆盖方向键、绕回、Home/End、preventDefault）。
2. **i18n**：已接线。`registerEnglishFallback(AvatarGroup.generated)` + `useComponentTranslator()`；默认名 `@astryx.avatarGroup.label`、键盘提示 `@astryx.avatarGroup.keyboardHint`。`AvatarGroupOverflow` 用 `@astryx.avatarGroup.overflow`（ICU `{count, number} more`，见该报告）。
3. **`AvatarGroup.Overflow` 复合挂载**：官方组件无静态子组件属性；Vue 版按 docs/02
   契约额外挂载（不改动具名导出）。
4. **动态变量名可读化**（`--astryx-avatar-group-overlap` vs 官方 `--x---_avatar-group-overlap`）：
   ADR-4 全局批准；官方预构建 CSS 用 `@property ... inherits:false` 注册全局变量，Vue 版
   在每个消费元素上直接写局部变量（同值），不依赖继承，行为等价。
5. **焦点环**：Overflow 按钮的 `focusOutlineProps` 以 `outline-*` 令牌照抄（AvatarGroup
   的 css-spec 允许）。

## 未覆盖/后续

- **parity:dom 限制**：fixtures schema 只能构造原始元素，组内 `Avatar`/`AvatarGroupOverflow`
  组合无法进入 L2（React 侧 children 与 Vue 默认插槽同 schema，但组件不能由 schema 构造）；
  组根 DOM 与子元素是否真是 Avatar 无关，因此 fixtures 用普通 `span` 占位，真实组合、
  上下文继承、roving focus 均由单测覆盖。
- 组的 `React.memo`/渲染性能等价物：无。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。