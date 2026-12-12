# Overlay 一致性报告

## Astryx 0.7.23 复核

- CSS 驱动的 hover 和 focus 揭示使用 `clip-path: inset(50%)` 排除隐藏内容的指针命中。操作控件留在 Tab 顺序中，容器获得焦点时立即解除裁剪。外部控制的关闭态继续使用 `inert`。
- 裁剪在淡出结束时生效，悬停淡入后延迟一帧解除。系统偏好或主题关闭动画时不引入额外等待。
- 样式核对覆盖 22 个键，无警告或缺失。新增用例检查三种自动揭示模式下焦点可达。jsdom 不测量动画帧及真实命中区域。

## 历史移植记录

- 官方来源：`src/Overlay/`（Overlay.tsx 147 行 + OverlayScrim.tsx 295 行 + useOverlay.tsx 243 行）
- Vue 实现：`packages/core/src/components/Overlay/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅（含下方已登记差异）
- 覆盖：fixtures 9 条（showOn × scrim × position × align × 受控/非受控）

## parity:css

`keys 22 · ✅ 22 · ⚠️ 0 · ❌ 0 · 多余属性 0`

## parity:dom

`fixtures 9 / ❌ 0`（官方 React SSR 与 Vue SSR 归一化后逐节点一致，含
ThemeProps 稳定类、`data-position`、MediaTheme 的 `data-astryx-media`、inert）。

公开 `useOverlay` 自带定位和裁剪样式，可直接绑定到现有 DOM 容器。
`containerProps` 同时保留 `onMouseUp` 和 Vue DOM 拼写 `onMouseup`。

## 已登记偏差

| # | 位置 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | 媒体查询首帧 | `useMediaQuery('(hover: none)')` 首帧取服务端默认值，挂载后读取设备能力 | `containerProps` 随查询和 `showOn` 响应式切换 |
| 2 | 圆角复制时机 | 官方 layout effect 在挂载和 Activity 重新显示时读取子元素。Vue 在挂载、容器和解析后的显示状态变化时读取 | 隐藏宿主恢复时的布局读顺序待核对 |

## 未覆盖

- `UseOverlayResult`、VNode 内容和共享 `useClickableContainer` 已接入。容器 click 跳过嵌套交互元素和容器内文本选择，`mouseup` 沿用共享容器规则，触摸切换只在 click 上触发。调用方原生监听排在遮罩处理之后。
- 无悬停设备的合成事件和实际嵌套控件仍待浏览器对照。

---

## L5 视觉回归（Wave 10，2026-11-24）

- 结果：`node scripts/parity/parity-visual.mjs Overlay` **9/9 ✅、最大差异率 0.000%**
  （修复前 `light-bottom-start` 0.269%、`dark-top-center` 0.381%、`controlled-open` 0.313% ❌）。
- 根因（**harness 问题，不是组件实现**）：官方 OverlayScrim 用 `MediaTheme` 包住内容，
  `MediaTheme` 的原子样式是 `display: contents` + `color: var(--color-text-primary)`。
  `parity-visual.mjs` 的 Vue 侧样式装配只扫 `packages/core/src/components/**/*.vue`，而
  `src/theme/MediaTheme.vue`（以及 `Theme.vue`）不在 components/ 下，其 `<style>` 从未注入
  → Vue 侧 MediaTheme 包装盒是普通 block（无 `display:contents`、无 color），dark scrim 上的
  说明文字仍是暗色，而官方是媒体上下文反色后的浅色。
- 修法：`collectVueStyles()` 抽出 `collectSfcDir()`，除 components/ 外再采集
  `packages/core/src/theme` 下 SFC 的 `<style>`（与 Vite 构建产出的 styles.css 对齐）。
  该修复同时消除 `Toast`（6/6 ✅）与 `Lightbox`（19/19 ✅）此前同类假差异。
