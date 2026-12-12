# ClickableCard（可点击卡片）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/ClickableCard/)
> `src/ClickableCard/ClickableCard.tsx`（503 行）+ `ClickableCard.doc.mjs` + `index.ts`
> + `src/hooks/useClickableContainer.ts`、`src/utils/{focusOutline,interactionOverlay,disabledInteraction,safeUrl}`。
> 一致性报告：[`docs/parity/ClickableCard.md`](../../../../../docs/parity/ClickableCard.md)。

整卡作为单个导航/动作目标的交互卡片：视觉全部复用 Card，交互层加 hover/按压覆盖层、
嵌套交互元素保护与视觉隐藏的可访问控件。

## 文件

| 文件 | 内容 |
| --- | --- |
| `ClickableCard.vue` | SFC：Card 组合 + 隐藏 button/a + 交互层样式 |
| `ClickableCard.types.ts` | `ClickableCardProps`（对齐官方 `.d.ts`） |
| `ClickableCard.fixtures.ts` | parity:dom 输入，28 条 fixtures |
| `ClickableCard.test.ts` | 24 个用例：SSR 分支 / 点击语义 / 导航 / 禁用 / 样式契约 |
| `clickableContainer.ts` | 官方 `useClickableContainer` 的组件内等价物（TEMP-PENDING） |
| `pressOverlay.css` | 官方 `interactionOverlayStyles.pressedAlpha`（触摸按压强度 + 释放动画） |
| `index.ts` | 导出组件与类型（对应官方 `index.ts` 的导出集合） |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `label: string`（必填） | `label` | 隐藏 button/a 的 `aria-label` |
| `onClick?: (event) => void` | `onClick` prop | 官方组件消费（不直接绑根元素），Vue 显式声明为 prop |
| `onMouseUp?` / `onPointerDown?` | 同名 prop | 与内部处理器**链式**调用（官方 `chainEventHandlers` 语义） |
| `href?: string` / `target?: string` | 同名 | 有 href → 隐藏 `<a>`（`LinkProvider` 的 router 组件优先，经 `useLinkComponent`）；导航前过共享 scheme 规则 |
| `isDisabled?: boolean`（默认 false） | `isDisabled` | 保留 tab 停点 + `aria-disabled`，阻止激活；链接卡片不渲染目的地；根元素不再展开 pressable 标记 |
| `padding/variant/elevation/width/height/maxWidth` | 同名 | 透传给 Card（视觉/尺寸契约同 Card） |
| `children: ReactNode` | **默认插槽** | 可包含嵌套交互元素（button/link/input…），点击它们不触发卡片动作 |
| `xstyle?: StyleXStyles` | `xstyle?: CSSProperties \| CSSProperties[]` | 合并进根元素内联样式（ADR-5） |
| `className` / `style` / `id` / 其余原生事件 | attrs 透传 | 合并到 Card 根 div（ADR-5） |

## DOM 契约（与官方逐字符一致）

```html
<!-- 动作卡片（无 href） -->
<div class="astryx-card … astryx-clickable-card astryx-clickable-card--bordered"
     data-variant="default" data-elevation="none" data-astryx-pressable>
  <button data-astryx-focus-owner type="button" aria-label="Open card" class="astryx-clickable-card__sr-only"></button>
  <slot />
</div>

<!-- 导航卡片（有 href） -->
<div class="astryx-card … astryx-clickable-card …" data-variant="default"
     data-elevation="none" data-astryx-pressable>
  <a data-astryx-focus-owner aria-label="Open settings" tabindex="0" class="astryx-clickable-card__sr-only" href="/settings"></a>
  <slot />
</div>

<!-- 禁用链接卡片：无目的地，role=link + aria-disabled + 保留 tab 停点 -->
<div class="astryx-card … astryx-clickable-card … astryx-clickable-card--disabled" …>
  <a data-astryx-focus-owner role="link" aria-label="Unavailable link" aria-disabled="true" tabindex="0" class="…sr-only…"></a>
  <slot />
</div>
```

- 0.7.23 使用 `data-astryx-focus-owner` 标记卡片内接收键盘焦点的原生按钮或链接。
- 卡片表面是普通 `<div>`，**没有** role / tabIndex；可访问角色、名称、焦点环由视觉隐藏的
  原生控件承担（官方设计：屏幕阅读器有真实可交互元素，视觉覆盖层覆盖整卡）；
- 根元素同时带 Card 的 `astryx-card` + 本组件的 `astryx-clickable-card`（主题两个面都可命中）；
- 内部修饰类：`--bordered`（default 变体）/ `--borderless`（其余变体，去掉透明 1px 边框
  避免 hover 覆盖层出现未着色细环）/ `--disabled`；`__sr-only` 为视觉隐藏控件。

## 交互语义

- 点击卡片表面 → 调用 `onClick`；`href` 存在时继续导航（`target="_blank"` / Ctrl / Cmd
  → `window.open(href, '_blank', 'noopener')`，否则代理点击隐藏链接让 router 接管）；
- 嵌套交互元素（button/a/input/select/textarea/role 交互元素/嵌套可点击容器）上的点击
  **不**触发卡片动作；容器内有文本选区时不导航；
- 中键 `mouseup` 在链接卡片上打开新标签；
- 禁用：根元素不挂 onClick/onMouseUp；隐藏 button/a 用
  `preventDefault + stopPropagation` 保持惰性（官方 `disabledInteractionProps`）；
  Enter/Space 被吞掉；
- 挂载后把 `data-pressable-container="true"` 写到根元素（官方 effect 行为；SSR 不输出）。

## 示例

```vue
<script setup lang="ts">
import {ClickableCard} from '@syntrofic/core/ClickableCard';
</script>

<template>
  <!-- 导航卡片 -->
  <ClickableCard label="Settings" href="/settings" elevation="low">
    <p>Settings</p>
    <p>Manage your preferences</p>
  </ClickableCard>

  <!-- 动作卡片；嵌套按钮独立工作 -->
  <ClickableCard label="Open modal" :onClick="() => (showModal = true)">
    <p>Click anywhere to open</p>
    <button type="button" @click="handleOther">Other action</button>
  </ClickableCard>
</template>
```

## 已登记偏差

1. **`useClickableContainer` 的组件内副本**（`clickableContainer.ts`）：官方 hook 属于
   `src/hooks/`，本批次写入范围只有组件目录 → 逐条移植为组件内文件（TEMP-PENDING）。
   与共享 `composables/` 合并后删除并改为从共享模块导入。行为一致；`isLayerSurface`
   （Tooltip/HoverCard 表面注册表）以「最近的 `data-astryx-layer-root`」近似。
2. **`pressOverlay.css` 独立文件**：`animation-name` 不在 `docs/specs/css/utils.json`
   声明集（提取器无法解析 keyframes 引用），写进 `<style>` 会被 parity:css 判为多余属性 ❌；
   故官方共享 `interactionOverlayStyles.pressedAlpha` 的声明放独立 CSS（同 Section/container.css
   做法），由 `index.ts` 引入。运行时行为一致。
3. **`content: ''` 的 parity:css ⚠️**：工具对官方值做了引号归一化（`""` → 空串），但对我们
   的声明取原始文本 `''`；属**工具归一化差异**，CSS 语义完全相同（见 parity 文档）。
4. **类名**：官方 StyleX 原子类 → 内部可读类（parity 归一化忽略）；稳定契约逐字符一致。
5. **`xstyle`**：官方 StyleXStyles（支持条件键）→ 普通 CSS 对象/数组（ADR-5）。
6. **禁用时的焦点恢复**：官方在链接卡片 `isDisabled` 翻转导致隐藏链接替换时把焦点还给新元素
   （`setInteractiveRef` 逻辑）已按同语义实现（Vue 模板 ref 回调），但 React 的「同一元素
   Activity/Suspense 重现」路径无 Vue 等价场景，未单独覆盖。

## 未覆盖 / 后续

- L5 视觉：真实浏览器中的 hover/按压覆盖层、按压释放动画（`@keyframes` + `@property` 插值）、
  嵌套 CheckboxInput/RadioListItem 控制盒（press box）在鼠标下的按压取消细节。
- 触摸按压控制器（`installPressFeedback`）在 jsdom 中只验证标记属性，不验证真实触摸手势。
- 键盘：隐藏控件获得焦点后的 Enter/Space 激活（依赖真实浏览器/AT，单测覆盖了事件处理器层）。

## 验收

```bash
export PATH=$REPO_ROOT/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/ClickableCard   # 24 passed
node scripts/parity/parity-dom.mjs ClickableCard                          # ✅ 28/28 fixtures
node scripts/parity/parity-css.mjs ClickableCard                          # keys 7 · ✅ 6 · ⚠️ 1 · ❌ 0
```
