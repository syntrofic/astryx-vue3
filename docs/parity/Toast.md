# Toast 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` `src/Toast/Toast.tsx`（535 行，含 ToastSurface）+
  `src/Toast/types.ts`（117 行）+ `src/Toast/useToast.tsx`（165 行）+
  `src/Toast/useToastGesture.ts`（496 行）+ `src/Toast/Toast.doc.mjs`
  （视口部分见 [ToastViewport.md](ToastViewport.md)）
- Vue 实现：`packages/core/src/components/Toast/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅（已登记偏差见下）
- 覆盖：fixtures 6 条（Toast）+ 4 条（ToastViewport 结构），variants：`type=info|error`、
  `isAutoHide=true|false`、`endContent` 有无、`isExiting`、数字 body、自定义时长；
  vitest 25 例
- 已登记偏差：
1. **MediaTheme 与 MediaDarkPage**：首帧根据主题和页面模式解析；挂载后复用共享表面测色。
   首次测色前通过 `MediaDarkPage` 供深色页面读取正确的文字侧。
2. **调用方主题**：兜底视口记录调用点的响应式 Theme 并在行内回放。相同 uniqueID 覆盖时
   保留原行的主题边界，避免重挂载卡片或打断焦点。
  3. **i18n**：已接线。`registerEnglishFallback(Toast.generated)` + `useComponentTranslator()`；
     关闭按钮 `aria-label` = `t('@astryx.toast.dismiss')` = `Dismiss notification`。
     视口 `aria-label` = `t('@astryx.toast.viewport')` = `Notifications`（在 `ToastViewportHost`
     解析，兜底视口同样生效，见 `ToastViewport` 报告）。无 Provider 时英文回退，DOM 不变。
  4. **渲染文本播报**复用 `useAnnounceRenderedText`。它读取可见块级文本，自定义布局排除交互控件，内容或 Toast 场次变化时向视口播报一次。
5. **共享手势宿主已接入**：`PanGestureRecognizer` 负责单指、首动和单向判定；Toast 保持本地位移、计时、触笔和完整的关闭阈值。Vue 目前仍使用触摸 move 的 `preventDefault` 兜底，因为现有宿主主要通过 Pointer Events 接收输入。未运行浏览器验证。
  6. **layerClickBoundary 缺失**：Vue 无「只截断 React 树冒泡、不 stopPropagation」等价物；
     仅保留 `data-astryx-layer-root` 标记（官方同样由 layerClickBoundary 输出）。
  7. **内部类命名**：官方仅有 StyleX 哈希类；Vue 内部类为 `astryx-toast__*` / `astryx-toast--*`，
     稳定契约保持 `.astryx-toast`、`.astryx-toast-close` 与 `data-type` 完全一致。
- 未覆盖/后续：
  - `renderContent` 与元素型 `endContent`/`body` 的 parity fixtures（函数型 prop 不可 JSON
    序列化）→ 由单测行为用例覆盖；
  - 滑动关闭的触摸事件在 jsdom 中无法构造 `TouchEvent`，手势只做静态实现 + 阈值逐条对照，
    未做自动化交互用例（后续可用 Playwright parity:visual 覆盖）；
  - 截图级视觉回归（parity:visual）未运行。

---

## L5 视觉回归（Wave 10 收口，2026-11-24/25）

验收：`node scripts/parity/parity-visual.mjs Toast` → **fixtures ✅ 6 / ❌ 0 · 组件 1/1 通过 · 最大差异率 0.000%**
（收口前：❌ 5，最大 2.90%；含 `info-number-body` 的 400×53 vs 400×52，属入场过渡在截图时刻的
transform/opacity 亚像素抖动，harness `animations:'disabled'` 落定后消失）。

**根因不在 Toast 实现，而在 L5 harness 的 Vue 样式装配**：`parity-visual.mjs` 的
`collectVueStyles()` 原先只扫 `packages/core/src/components/*/*.vue`，漏掉
`packages/core/src/theme/*.vue`。于是 Vue 侧截图里：

- `MediaTheme.vue` 的 `.astryx-media-theme__root { display: contents }` 缺失 → 官方
  `display:contents` 的宿主在 Vue 侧变成 block（换行/盒尺寸风险）；
- `.astryx-media-theme__active { color: var(--color-text-primary) }` 缺失 → 反转表面
  （`data-astryx-media="dark"`，底色 `--color-background-inverted`）上的正文/关闭图标
  掉回页面正文色（黑字压深底，强差异 392–530 px，2.1–2.9%）。

修法：harness 的 Vue 样式装配补入 `packages/core/src/theme` 下 SFC 的 `<style>`（Vite 构建
产物本就包含它们；这是装配对称性修复，不是放宽阈值/改截图口径）。修复后 Toast 零组件改动即
全部逐像素一致（含 2 个 error 变体、endContent、isExiting、数字 body 分支）。

> 该 harness 修正同时消除了其他使用 `MediaTheme` 的组件（Overlay/Lightbox 等）的同类假差异；
> 运行时测色与 `MediaDarkPage` 已接入，相关浏览器行为未重新验收。

## props API 差异（审计残留说明）

- **内部 props 拆分**：官方 `Toast` 公开组件（`ToastProps`）与内部 `ToastSurface`
  （`ToastSurfaceProps extends ToastProps`，额外携带 `announce` / `timerKey` /
  `isRenderedBodyAnnouncement` / `hasEntryStarted` / `gestureDirection`）分层。本地把
  原 `Toast.vue` 实现整体移入新 `ToastSurface.vue`（含 `ToastSurfaceProps`），
  `Toast.vue` 改为薄包装（固定 `gestureDirection=1`），`ToastRow.vue` 直接消费
  `ToastSurface`。公开 `ToastProps` 不再含内部 props，与官方逐字一致。

## 主题 census 对齐（2026-11-28，oracle PartData 门禁）

- 根的 `font-size` / `line-height` 与动作行 `block-size` 改用编译产物的 `var(--text-body-size)` / `var(--text-body-leading)`（spec JSON 把 `typeScaleDefaults` 解析为 `--font-size-base` / `1.4286`，与 astryx.css 不同，L3 只报 ⚠️）。
- 关闭按钮 `.astryx-button.astryx-toast-close { color: inherit }`：官方 close 样式在 Button xstyle 末位胜过 ghost color；单类选择器会输给 `[data-variant='ghost']`。

门禁：`scripts/theme-editor-preview/theme-editor-census-oracle-parity.test.mjs`（对照 `oracle-census.generated.json`）。
