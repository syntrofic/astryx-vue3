# Overlay — 媒体内容上的遮罩层

- 官方来源：`src/Overlay/Overlay.tsx`（147 行）+ `OverlayScrim.tsx`（295 行）+
  `useOverlay.tsx`（243 行）+ `overlay.markers.stylex.ts`
- Vue 实现：`packages/core/src/components/Overlay/`

## API 映射

| 官方 | Vue |
| --- | --- |
| `children` | 默认插槽 |
| `content`（ReactNode） | `content` prop 接受 Vue VNode 和文本，也可用 `#content` 插槽 |
| `showOn` / `isOpen` / `scrim` / `position` / `align` | 同名 props（`showOn` 默认 `'always'`，`scrim` 默认 `'dark'`） |
| `className` / `xstyle` / `style` | 同名 props / 原生 `class` / `style` |
| `useOverlay()` | `UseOverlayResult` 包含 `containerRef`、`containerProps`、`element: ComputedRef<VNode \| null>`、`renderOverlay` 和 `effectiveIsOpen` |

事件：全部为原生事件（透传到根元素，官方同样）。无 `emits`。

## 示例

```vue
<Overlay showOn="hover" content="Quick view">
  <AspectRatio :ratio="16 / 9">
    <img src="/hero.jpg" alt="" />
  </AspectRatio>
</Overlay>
```

## 已知偏差

- 无悬停设备使用共享点击容器，在点击嵌套控件或选择文字时保留当前遮罩状态。
- 子元素圆角在挂载、容器和打开状态变化时复制，隐藏宿主重新显示时的布局顺序待核对。

parity：CSS ✅ / DOM ✅（9 fixtures）。
