# HoverCard — hover/focus 可交互浮层

- 官方来源：`src/HoverCard/HoverCard.tsx`（423 行）+ `useHoverCard.tsx`（769 行，
  核心子集）+ `popupTrigger.ts` / `mergeIds.ts`
- Vue 实现：`packages/core/src/components/HoverCard/`
- 一致性报告：[docs/parity/HoverCard.md](../../../../../docs/parity/HoverCard.md)

## API 映射

### 组件

| 官方 | Vue |
| --- | --- |
| `children` | 默认插槽（纯文本 → `<span tabindex=0>`；元素 → `display:contents` 的 `<span>` 包裹） |
| `content`（ReactNode） | `content` prop 或 `content` 具名插槽 |
| `placement` / `alignment` / `delay` / `hideDelay` | 同名 props（默认 above / center / 300 / 200） |
| `focusTrigger` / `touchTrigger` / `isEnabled` | 同名 props |
| `label` | 同名 prop：提供时弹层 `role="dialog"` + `aria-label`；省略时 `role="group"` |
| `isOpen` / `isDefaultOpen` | 同名 props（`isOpen` 受控） |
| `onOpenChange` | `@open-change`（另提供 `@update:open`） |
| `xstyle` / `className` / `style` | 落到弹层**容器**（与主题表面同一元素，官方同语义） |

`defineExpose`：`isOpen`、`show`、`hide`、`id`。

### `useHoverCard()`（低层挂载 API）

非组件包装场景（把卡片挂到**既有元素**上而不改它的 DOM，如 Timestamp 的 `<time>`）：

```ts
import {useHoverCard} from '@syntrofic/core/HoverCard';

const hoverCard = useHoverCard({placement: 'above', label: 'Details'});
// 模板：<time :ref="hoverCard.ref" ...>…</time>
//       <component :is="hoverCard.renderHoverCard(<your content>)" />
```

| 官方 `HoverCardReturn` | Vue | 说明 |
| --- | --- | --- |
| `ref` | `ref` | `positionRef` + `interactionRef` |
| `positionRef` | 同名 | 定位锚点：层显示期间由 Layer 在元素上写 `anchor-name`（关闭后移除） |
| `interactionRef` | 同名 | 交互元素：hover / focus / touch 监听 |
| `anchorId` / `id` / `describedBy` | 同名 | `anchorId = --astryx-layer-<id>`；`describedBy` 是 `id` 的兼容别名 |
| `isOpen` | `ComputedRef<boolean>` | 供 `aria-controls`/`aria-expanded` 连线 |
| `show` / `hide` | 同名 | 命令式（`show` 绕过 hover 延迟） |
| `renderHoverCard(children, props?)` | 同参数，返回 **VNode** | `children` 可为内容或 `() => 内容`；`props` 覆盖 `placement`/`alignment`/`className`/`xstyle`/`style` |

选项全部接受 `MaybeRefOrGetter`（Vue props 本就响应式：传 `() => props.placement` 即可）。
`renderHoverCard` 的 VNode 在消费者渲染期间创建/更新，因此 `isOpen`、锚点、placement 变化会随消费者的重渲染同步；在模板中用 `<component :is="…"/>` 渲染即可。

状态机（延迟、悬停桥接、受控语义）与 `HoverCard` 组件共用同一份实现；`useHoverCard` 的消费者自动获得 `.astryx-hover-card` 表面样式（`hoverCard.css` side-effect import），无需加载 `HoverCard.vue`。

## ARIA 规则（与官方一致）

- 未具名：弹层 `role="group"`，触发器 `aria-describedby` = 弹层 id。
- 具名：弹层 `role="dialog" aria-label=label`；触发器按角色能力补
  `aria-haspopup="dialog"` / `aria-expanded`，打开时用 `aria-controls` 指向卡片
  （role-less span 不支持 popup 属性，只在该卡片打开时给 `aria-controls`），
  卸载/替换触发器时恢复原值。

## 示例

```vue
<HoverCard content="..." label="User profile">
  <Button label="Ada Lovelace" />
</HoverCard>
```

## 已登记偏差

- Escape 后把焦点还给触发器的 restore 逻辑未移植。
- 触摸 tap 判定（`useTouchTriggerInternal`）为简化实现。
- `focusTrigger` 通过共享策略区分自动探测、始终打开和禁止焦点打开。
- `renderHoverCard` 返回 VNode（官方返回 ReactNode）：Vue 没有「返回元素即挂载」的对应原语。
- 根 barrel（`packages/core/src/index.ts`，Lead 维护）尚未重新导出 `useHoverCard`；子路径 `@syntrofic/core/HoverCard` 已导出。

parity：CSS ✅ / DOM ✅（6 fixtures）。
