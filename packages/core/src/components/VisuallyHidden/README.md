# VisuallyHidden

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/VisuallyHidden/VisuallyHidden.tsx`（155 行）+ `VisuallyHidden/index.ts` + `VisuallyHidden.doc.mjs`
- Vue 实现：`packages/core/src/components/VisuallyHidden/`

## DOM 契约（与官方 SSR 逐字符核对）

```html
<!-- <VisuallyHidden>hidden text</VisuallyHidden> -->
<span class="x10l6tqk x1i1rx1s …">hidden text</span>

<!-- <VisuallyHidden as="div" aria-live="polite" id="live">status</VisuallyHidden> -->
<div aria-live="polite" id="live" class="…">status</div>
```

| 属性 | 说明 |
| --- | --- |
| 稳定类名 | **无**：官方刻意不调用 `themeProps`，没有 `astryx-*` 稳定类，也没有主题面（`doc.mjs` 无 `theming`）。Vue 版遵守同一契约，只挂内部 clip 类 `astryx-visually-hidden__clip`（parity 归一化忽略内部类） |
| `aria-*` / `role` / `id` / `data-*` / 事件 | 原样透传（官方 `props` 在固定样式之前展开） |
| `class` / `style` | **被丢弃**：官方接口从 `BaseProps` 移除两者，运行期也从 rest 摘掉；Vue 版同样在 attrs 中过滤 |
| `xstyle` | 声明但**忽略**（官方为兼容 0.7.2 保留，计划 minor 移除） |

clip 方案（逐条照抄官方，不用 `clip-path` 等替代技术）：

```
position:absolute; width:1px; height:1px; margin:-1px; padding:0;
overflow:hidden; clip:rect(0, 0, 0, 0); white-space:nowrap; border-style:none;
inset-block-start:0; inset-inline-start:0; pointer-events:none; user-select:none;
```

## API 映射

| 官方 | Vue | 默认 |
| --- | --- | --- |
| `children` | 默认插槽 | |
| `as` | `as?: string \| Component` | `'span'` |
| `xstyle` | `xstyle?`（忽略） | — |
| `ref` | `defineExpose({el})` | |
| `className` / `style` | Vue attrs 中**丢弃** | — |

## 偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 无 `astryx-visually-hidden` 稳定类 | 官方本身没有（无 `themeProps` 调用、无主题面）；Vue 版需要内部类挂 clip 声明 | 与官方一致；不可能也不应该通过主题覆写 VisuallyHidden |
| `xstyle` 接受但忽略（普通 CSS 对象类型） | 官方同样忽略（仅类型兼容） | 无 |
| `ref` 用 `defineExpose({el})` | ADR-5 | `ref.value.el` |

## 示例

```vue
<!-- 图标按钮的可访问名 -->
<IconButton icon="trash">
  <VisuallyHidden>删除</VisuallyHidden>
</IconButton>

<!-- aria-live 播报区 -->
<VisuallyHidden as="div" aria-live="polite">
  {{ `已把「${task}」移到「${column}」` }}
</VisuallyHidden>
```

## 未覆盖 / 后续

- 无（官方无行为/hook；纯结构 + 固定样式）。
