# EmptyState（空状态）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/EmptyState/)
> `src/EmptyState/EmptyState.tsx`（214 行）+ `EmptyState.doc.mjs` + `index.ts`
> + `src/hooks/AnnounceRenderedText.tsx`（内部客户端岛）。
> 一致性报告：[`docs/parity/EmptyState.md`](../../../../../docs/parity/EmptyState.md)。

内容区域的空状态占位：可选图标/插图 + 标题 + 可选描述 + 可选操作按钮。

## 文件

| 文件 | 内容 |
| --- | --- |
| `EmptyState.vue` | SFC：模板 + `script setup lang="ts"` + 非 scoped `<style>` |
| `EmptyState.types.ts` | `EmptyStateProps` / `EmptyStateHeadingLevel`（对齐官方 `.d.ts`） |
| `EmptyState.fixtures.ts` | parity:dom 输入，12 条 fixtures |
| `EmptyState.test.ts` | 22 个用例：SSR 结构 / headingLevel / compact / 插槽 / attrs / 播报 / 样式契约 |
| `index.ts` | 导出组件与类型（对应官方 `index.ts` 的导出集合） |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `title: string`（必填） | `title` | 渲染为 `headingLevel` 指定的 h1–h6 |
| `description?: string` | `description` | 可选描述；`null`/`undefined`/`''` 不渲染（官方 `isRenderable` 语义） |
| `icon?: ReactNode` | `icon?: VNodeChild` / `#icon` | 装饰性：包在 `<div aria-hidden="true">` 内，位于文本组之前 |
| `actions?: ReactNode` | `actions?: VNodeChild` / `#actions` | 操作按钮：包在内部 actions div 内，位于文本组之后；compact 时纵向排列 |
| `headingLevel?: 1..6`（默认 3） | `headingLevel` | 只改标签（h1–h6），不改视觉字号 |
| `isCompact?: boolean`（默认 false） | `isCompact` | 紧凑间距；反射为根/标题/描述的 `data-variant="compact"` |
| `xstyle?: StyleXStyles` | `xstyle?: CSSProperties \| CSSProperties[]` | 合并进根元素内联样式（ADR-5） |
| `className` / `style` / `id` / `aria-*` / `data-*` / 原生事件 | attrs 透传 | 合并到根元素（ADR-5） |
| `ref?: React.Ref<HTMLDivElement>` | `defineExpose({el})` | 单根组件 |

## DOM 契约（与官方逐字符一致）

```html
<div class="astryx-empty-state" data-variant="compact"> <!-- data-variant 仅 compact -->
  <div aria-hidden="true"><slot name="icon" /></div>       <!-- 仅当提供 icon 槽 -->
  <div class="astryx-empty-state__text-group">            <!-- 官方 AnnounceRenderedText 的 div -->
    <h3 class="astryx-empty-state-title">No results found</h3>
    <div class="astryx-empty-state-description">Try adjusting your filters.</div>
  </div>
  <div class="astryx-empty-state__actions"><slot name="actions" /></div> <!-- 仅当提供 actions 槽 -->
</div>
```

- 根元素 `themeProps('empty-state', {variant})`：`data-variant` 只在 compact 时输出；
- 标题与描述是**主题目标**：稳定类 `astryx-empty-state-title` / `astryx-empty-state-description`，
  同样只在 compact 时输出 `data-variant`；
- 文本组 / actions 在官方只有 StyleX 原子类，Vue 版用内部类 `astryx-empty-state__text-group`
  / `__actions`（parity 归一化忽略）。

## 无障碍（AnnounceRenderedText）

官方用一个内部客户端岛 `AnnounceRenderedText` 包住标题+描述：
服务端只渲染那个 `div`；客户端在内容**出现或变化**时通过常驻 polite live region
**播报一次**，但**页面加载/水合时已存在的内容不播报**（`skipFirstRender`，
spec:AST-086 FR2/FR11）。Vue 版用 `composables/useAnnounce` + `onMounted`/`onUpdated`
等价实现（组件内不产生 live region DOM）。见 parity 文档「已登记偏差」中的简化点。

## 示例

```vue
<script setup lang="ts">
import {EmptyState} from '@syntrofic/core/EmptyState';
</script>

<template>
  <!-- 最小用法 -->
  <EmptyState
    title="No results found"
    description="Try adjusting your search or filters." />

  <!-- 图标 + 描述 + 操作 -->
  <EmptyState title="No messages" description="You're all caught up!">
    <template #icon><Icon icon="inbox" size="lg" /></template>
    <template #actions><Button label="Compose" variant="primary" /></template>
  </EmptyState>

  <!-- 紧凑 + 自定义语义层级 -->
  <EmptyState title="No items" heading-level="2" is-compact />
</template>
```

## 已登记偏差

1. **图标与操作**：VNode props 与具名插槽均受支持。Vue 插槽的空注释占位不会创建包裹元素。
2. **AnnounceRenderedText**：按实际渲染的文字块礼貌播报。页面加载、水合与祖先 live region
   内的内容不重复播报。水合判断使用 Vue 3.5 组件 setup 时已绑定的 VNode DOM。
3. **类名**：官方 StyleX 原子类 → 内部可读类（parity 归一化忽略）；稳定契约逐字符一致。
4. **`xstyle`**：官方 StyleXStyles（支持条件键）→ 普通 CSS 对象/数组（ADR-5 全局偏差）。
5. **`displayName`**：无 Vue 等价物（`defineOptions({name})` 对等）。

## 未覆盖 / 后续

- `icon` / `actions` 的 parity:dom：fixtures harness 只向两侧传默认插槽作为 children，
  无法表达这两条分支 → 由 `EmptyState.test.ts` 单测覆盖（SSR DOM 逐字符断言）。
- 播报行为（live region 内容、时机、去重）：需真实 AT/浏览器或对 `composables/useAnnounce`
  的模块级断言；本组件单测只验证「组件内不产生 live region DOM」「更新不抛错」。
- L5 视觉：图标尺寸/操作按钮布局、compact 纵向排列在真实浏览器中的表现。
- `isRenderable` 的空 fragment 边界（见偏差 1）。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/EmptyState   # 22 passed
node scripts/parity/parity-dom.mjs EmptyState                          # ✅ 12/12 fixtures
node scripts/parity/parity-css.mjs EmptyState                          # keys 9 · ✅ 9 · ❌ 0
```
