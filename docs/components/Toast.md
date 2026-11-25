# Toast

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Overlay / Toast · 官方源码 `Toast`（2438 行）

Toast shows a brief, non-blocking notification to confirm an action or present temporary information; show one with `const showToast = useToast()`, which needs no provider or mounted ToastViewport: inside LayerProvider (or a ToastViewport) it uses that viewport, and otherwise the first toast mounts a fallback viewport on document.body with a development warning. Use it for scenarios where the user needs feedback but not a decision, such as saving, deleting, or changing a status.

For production use, prefer the `useToast()` hook; it handles positioning, stacking, auto-dismiss, and deduplication via `ToastViewport`. Only the viewport announces a toast: a `Toast` rendered on its own, as in a preview, is not a live region and announces nothing. Toasts stay within viewport and safe-area gutters, wrap long message content, and enter, exit, or swipe-dismiss toward their configured top or bottom edge. The vertical swipe uses the same spatial model as placement motion: top Toasts leave upward and bottom Toasts leave downward. Swipe waits for dominant edge-directed intent before cancelling native touch movement and reports the existing manual dismissal reason. Pen is supported as direct-contact input; mouse drag is excluded to avoid conflicting with desktop text selection, where the visible close control remains available. Set `isAutoHide: false` explicitly when an action or message must remain available. The `Toast` component renders the visual toast element inline and is useful for previews, documentation, and static showcases where the viewport lifecycle is not needed. Host `data-*` attributes on `Toast` reach the toast element; its role, live-region attributes, and theme attributes stay component-owned.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `body` | `ReactNode` | ✅ | `` | Primary message content. |
| `type` | `'info' \| 'error'` |  | `'info'` | Toast type controlling background color. Error toasts persist until dismissed. |
| `isAutoHide` | `boolean` |  | `` | Whether the toast auto-dismisses. Defaults to true for info, false for error. |
| `autoHideDuration` | `number` |  | `5000` | Duration in ms before auto-dismiss. Timed content must satisfy WCAG 2.2.1. |
| `isExiting` | `boolean` |  | `false` | Whether the toast is leaving: it plays its exit motion and stops responding to swipes. The toast viewport sets it while a toast leaves; set it only when you render Toast yourself. |
| `endContent` | `ReactNode` |  | `` | Content rendered at the trailing end (e.g. Undo button, link). Keep action labels short. |
| `uniqueID` | `string` |  | `` | Unique identifier for deduplication. |
| `collisionBehavior` | `'overwrite' \| 'ignore'` |  | `'overwrite'` | Behavior when a toast with matching uniqueID already exists. |
| `onHide` | `(reason: "auto" \| "manual") => void` |  | `` | Callback fired when the toast is removed. |
| `onDismiss` | `(reason: "auto" \| "manual") => void` | ✅ | `` | Callback fired when the toast is dismissed. |
| `renderContent` | `(toast: ToastContentRenderProps) => ReactNode` |  | `` | Replaces the content of this toast's card with your own layout. Astryx keeps the card, its astryx-toast theme target and auto-hide behavior (inside a ToastViewport the viewport announces the toast, over a modal too, and the card itself is not a live region), then hands the renderer the message, endContent, resolved toast settings and a dismiss callback. The custom renderer owns every control in its layout: compose the control you want and call dismiss from it. Astryx does not inject a fallback close into custom content. Per-toast: an app shares one layout by wrapping useToast and passing it on every call, while a toast raised by library code that never passes it renders as an ordinary Astryx toast. The argument is {body, endContent, type, isAutoHide, autoHideDuration, dismiss}, where type is 'info' \| 'error'. |

**关键词**：`toast`、`notification`、`snackbar`、`alert`、`message`、`feedback`、`status`

## Vue 用法

# Toast（命令式通知 + 视口宿主）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Toast/)
> `Toast.tsx`（535 行）+ `ToastViewport.tsx`（1089 行）+ `useToast.tsx`（165 行）+
> `useToastGesture.ts`（496 行）+ `types.ts` / `ToastContext.ts` / `index.ts`。
> 一致性报告：[docs/parity/Toast.md](../../../../../docs/parity/Toast.md)、
> [docs/parity/ToastViewport.md](../../../../../docs/parity/ToastViewport.md)。

简短、非阻塞的通知：`const toast = useToast()` 返回的是 **show 函数本身**（官方形状），
调用它显示一条 toast 并返回 dismiss 函数。Toast 支持自动消失、hover/focus/窗口失焦暂停、
堆叠、uniqueID 去重、触摸/触控笔滑动关闭、上下四个位置的视口、顶部 popover 顶层。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Toast.vue` | 单条 toast 卡片（官方 `Toast` / `ToastSurface`）：视觉、计时、暂停、手势、MediaTheme |
| `ToastViewport.vue` | 公开视口 provider（官方 `ToastViewport`）：读取 LayerProvider 配置，创建 store，提供上下文 |
| `ToastViewportHost.vue` | 私有宿主：provide 上下文 + `display: contents` outlet + Teleport 到 app 内宿主 |
| `ToastStack.vue` | 私有视口元素/堆栈：`role=region`、popover 顶层、F6、focusin 记录、行列表 |
| `ToastRow.vue` | 私有堆栈行：grid 开合/退场动画、`data-toast-id`、行间距 |
| `ToastRender.ts` | 私有 renderless 组件：在模板里承接 body/endContent/renderContent 的 render 函数 |
| `useToast.ts` | 命令式入口：`useToast()`、`createToastPlugin()` / `ToastPlugin`、兜底视口 |
| `useToastGesture.ts` | 私有 touch/pen 滑动手势（阈值逐条照抄官方） |
| `toastStore.ts` | 私有视口状态机：队列、去重、maxVisible、播报、焦点交接 |
| `toastContext.ts` | 私有上下文 / 队列 / `findToastNamesake`（官方 Layer/toastHost 的等价物） |
| `toastMedia.ts` / `toastColor.ts` | MediaTheme 表面明暗面决议（官方 invertedSurfaceSide + mediaSide） |
| `Toast.types.ts` | 与官方 types.ts / ToastProps / ToastViewportProps 对齐的类型 |
| `Toast.fixtures.ts` / `ToastViewport.fixtures.ts` | parity fixtures（6 + 4 条） |
| `Toast.test.ts` | 25 个用例（SSR、计时暂停、renderContent、视口/去重/播报/F6/焦点交接、兜底视口/插件） |
| `index.ts` | 导出组件与类型（= 官方 index.ts 集合 + Vue 增补的插件/上下文） |

## API 映射

### `useToast()`（官方 hook → Vue composable）

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `const showToast = useToast()` | `const showToast = useToast()` | 返回值是 show 函数本身；可在 setup 或（Vue）任意有注入上下文处调用 |
| `showToast(options)` | `showToast(options)` | 显示 toast，返回 `() => void` dismiss |
| 无 provider 时挂 fallback React root | 无 provider 时挂兜底 Vue app 到 `document.body`（`data-astryx-toast-fallback`） | 开发期给出一次警告；SSR 中调用会抛官方同款错误 |
| `LayerProvider` 的 toast outlet | `ToastViewport` 组件（显式）或 `createToastPlugin()`（app 级） | Vue 版 LayerProvider 尚未提供视口能力，见下方「与 LayerProvider 的集成」 |

`ToastOptions` 字段与官方一一对应：`body` / `type` / `isAutoHide` / `autoHideDuration` /
`endContent` / `renderContent` / `uniqueID` / `collisionBehavior` / `onHide`。
默认值同官方：`type='info'`；`isAutoHide` info→true、error→false；`autoHideDuration=5000`；
`collisionBehavior='overwrite'`。

### `Toast`（内联卡片）

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `type: 'info' \| 'error'`（必填） | `type` | 反射 `data-type`；error 用 error-inverted 底色 |
| `body: ReactNode`（必填） | `body: ToastContent` + **默认插槽** | 标量/VNode/组件均可；插槽优先 |
| `endContent?: ReactNode` | `endContent?: ToastContent` + **`end-content` 插槽** | 尾部操作（Undo/Retry…） |
| `isAutoHide: boolean` / `autoHideDuration: number` | 同名 | 视口会先解析默认值再传入（与官方 ToastRow 一致） |
| `isExiting?: boolean` | 同名 | 播放退场动效并禁用手势 |
| `onDismiss: (reason: 'auto' \| 'manual') => void` | **`@dismiss="reason => …"`** | ADR-5 回调 → emit |
| `renderContent?: (toast) => ReactNode` | 同名函数 prop | 入参 `{body,endContent,type,isAutoHide,autoHideDuration,dismiss}`；**不注入**默认关闭按钮 |
| `announce?` / `timerKey?` / `hasEntryStarted?` / `gestureDirection?` | 同名（`@internal`） | ToastViewport → ToastSurface 的内部接线（官方同样不公开在 ToastProps 文档里） |

### `ToastViewport`

| 官方 | Vue 版 | 说明 |
| --- | --- | --- |
| `position?: 'topEnd' \| 'topStart' \| 'bottomEnd' \| 'bottomStart'`（默认 bottomEnd） | 同名 | 未传时读 `LayerProvider` 的 `toast.position` |
| `maxVisible?: number`（默认 5；`0` = 全部显示） | 同名 | 未传时读 `LayerProvider.toast.maxVisible` |
| `inset?: {top,bottom,start,end}` | 同名 | 逐边覆盖；数字 = px，写内联样式 |
| `layerInset?: LayerInset` | 同名 | 未传时读 `LayerProvider.inset` → `--astryx-layer-inset-*` |
| `isTopLayer?: boolean`（默认 true） | 同名 | `popover="manual"` + `showPopover()`；未传/不支持 popover 时 `false`/就地渲染 |
| `children` | **默认插槽** | SSR 先渲染 children，再渲染 outlet |

### Vue 增补

| 导出 | 说明 |
| --- | --- |
| `createToastPlugin(options?)` | `app.use(...)`：app 级 provide toast 上下文并挂全局视口（与兜底视口同一单例） |
| `ToastPlugin` | 默认配置插件实例 |
| `useToastContext()` / `provideToastContext()` / `TOAST_CONTEXT_KEY` | 上下文接线（官方在内部 `Layer/toastHost`，不导出） |
| `ToastContent` | `ReactNode` 的 Vue 投影类型 |
| `createToastQueue()` / `findToastNamesake()` | 官方 toastHost 队列/冲突规则的等价物 |

## 用法

```vue
<!-- 1) 应用树内使用视口（推荐，主题继承完整） -->
<ToastViewport position="bottomEnd" :max-visible="3">
  <App />
</ToastViewport>
```

```vue
<!-- 2) 或 app 级插件（组件树外也能 toast） -->
<script setup lang="ts">
import {createToastPlugin} from '@syntrofic/core/Toast';
const app = createApp(App);
app.use(createToastPlugin({position: 'bottomEnd'}));
</script>
```

```vue
<script setup lang="ts">
import {useToast} from '@syntrofic/core/Toast';
const toast = useToast();

async function save() {
  try {
    await saveData();
    toast({body: 'Saved successfully'});
  } catch {
    toast({body: 'Failed to save', type: 'error'}); // error 默认不自动消失
  }
}

// 带 Undo：dismiss 函数由 showToast 返回
function deleteItem() {
  const dismiss = toast({
    body: 'Deleted',
    endContent: h(Button, {label: 'Undo', variant: 'ghost', onClick: () => { restore(); dismiss(); }}),
  });
}
</script>
```

## DOM / 主题契约

```html
<!-- 视口（客户端顶层） -->
<div class="astryx-toast-viewport…（Vue 内部类 astryx-toast__viewport）"
     role="region" aria-label="Notifications" tabindex="-1" popover="manual"
     data-astryx-layer-root="">
  <div class="astryx-toast__row" data-toast-id="astryx-toast-1">   <!-- grid 开合行 -->
    <div class="astryx-toast__row-inner">
      <div class="astryx-toast" data-type="info">                  <!-- 主题 target -->
        <div data-astryx-media="dark">                             <!-- MediaTheme 表面 -->
          <div class="astryx-toast__inner">
            <div class="astryx-toast__content">…body…</div>
            <div class="astryx-toast__end-content">
              …endContent…
              <button class="astryx-button astryx-toast-close" aria-label="Dismiss notification">
                …
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
```

- 主题 target（官方 doc.mjs `theming.targets`）：`.astryx-toast`（visualProp `type` → `data-type`）、
  `.astryx-toast-close`；
- 私有 CSS 变量（官方 doc.mjs `theming.vars`）：`--_toast-slide-y`（视口 → 行写入入场方向）、
  `--_toast-swipe-y` / `--_toast-swipe-opacity` / `--_toast-swipe-scale` / `--_toast-swipe-exit-y`
  （手势拖动与退场，逐字节同名）；
- 卡片本身**不是** live region：视口把文本写入共享的常驻 live region
  （`role="status"` / `role="alert"` + `aria-live`，由 `useAnnounce` 提供）；
- `role=region` / `aria-label="Notifications"` / `tabindex="-1"` 仅在存在 toast 时输出；
- 空视口 `display: none`（iOS Safari 底部工具栏着色问题，官方注释）。

## 行为要点（逐条对齐官方）

1. **自动消失**：每条 toast 独立计时；`hover`（鼠标进入卡片）、卡片内 `focus`（focusevent
   在内部控件间移动不恢复）、触摸/触控笔手势、窗口失焦各自独立暂停，全部解除才恢复；
   暂停时把已过时间从剩余时间扣除，恢复后剩余时间下限 1000ms。
2. **uniqueID 去重**：`overwrite`（默认）原地替换（保留 rowKey，卡片不重挂载、焦点不丢）并
   重置该条计时；`ignore` 丢弃新 toast。
3. **maxVisible**：只显示窗口内最新的 N 条（`0` = 全部）；正被挤出的退场 toast 立即从列表移除。
4. **滑动关闭**：touch/pen；首动决定意图（横向或反向 → 放弃并恢复计时）；纵向拖动实时写
   `--_toast-swipe-*`；松手达到 `max(高度×0.4, 48px)` 或平均速度 > 1.2px/ms 即关闭，写
   `--_toast-swipe-exit-y`（±120%）交给退场动画；鼠标拖动不启用。
5. **焦点**：F6 跳到最新 toast 的第一个控件；关闭持有焦点的 toast 时按
   「后一个可见 toast → 前一个 → 进入视口前的元素 → 视口容器」交接焦点。
6. **播报**：仅视口播报；纯文本 body 在 dispatch 时按 info=`polite`（role=status）、
   error=`assertive`（role=alert）播报；组件/自定义布局在渲染后读取文本（排除交互控件）。

## 与 LayerProvider 的集成（TEMP-PENDING）

官方 `LayerProvider` 内部渲染 `ToastHostOutlet`：注册表里的 `ToastViewport` 自动挂载，
`<LayerProvider toast={{position, maxVisible}}>` 即可启用。Vue 版 `LayerProvider` 目前只
提供 `toastConfig`/`inset` 上下文、不渲染视口（Layer 目录由其它代理维护，本组件未改动），
因此 Toast 目录自建最小视口并做了兼容：

- `<ToastViewport>` 显式使用（等价官方用法），或 `createToastPlugin()` app 级挂载；
- `ToastViewport` 在未传 `position` / `maxVisible` / `layerInset` 时读取 LayerProvider 配置，
  保证 provider 配置仍然生效；
- 等 Vue 版 LayerProvider 提供 toast outlet 后，可把 `ToastViewportHost` 接入注册表
  （store/上下文已模块化，替换成本低）。

## 已登记偏差

1. **MediaTheme 表面明暗面**：`MediaTheme` 组件**已移植**（`src/theme/MediaTheme.vue`），首帧决议与官方一致
   （`invertedSideIn` + 页面模式回退），但其 `auto` 模式的运行时测色（官方 `useAutoMediaMode`）未移植、
   `MediaDarkPage` 深色页首屏优化未移植（TEMP-PENDING）。
2. **callerTheme**：官方兜底视口记录「发起 toast 时所在 Theme」并回放；Vue 兜底视口挂在
   `<body>`，继承 `<html>`/`<body>` 的 CSS 变量，但不解析调用点 `<Theme>` 作用域令牌。
3. **popover 能力探测**：官方无条件写 `popover="manual"`；Vue 版在运行时确认
   `showPopover` 存在后再写（jsdom/老浏览器有 `[popover]{display:none}` UA 规则但无
   API，无条件写会永久隐藏视口）。真实浏览器行为与官方一致。
4. **顶层视口不随模态换宿主**：官方在 dialog 打开时把视口 host 移进最新 modal outlet
   （`getActiveModalOutlet`），Vue 版 Layer 尚无 modal outlet 注册表，`popover` 顶层已覆盖
   普通场景；该重挂载路径未移植（TEMP-PENDING）。
5. **layerClickBoundary（React 树事件截断）**：Vue 无等价物（原生事件与 Vue 事件冒泡不同），
   仅保留 `data-astryx-layer-root` 标记。
6. **i18n**：已接线。关闭按钮 `t('@astryx.toast.dismiss')` = `Dismiss notification`；
   视口 `aria-label` = `t('@astryx.toast.viewport')` = `Notifications`（在
   `ToastViewportHost` 解析，兜底视口同样生效）；无 Provider 时英文回退。
7. **内部类**：官方只有 StyleX 哈希类；Vue 内部类统一为 `astryx-toast__*` / `astryx-toast--*`
   （不参与 parity），稳定契约只有 `.astryx-toast`、`.astryx-toast-close` 与 `data-*`。
8. **手势宿主**：官方 `PanGestureRecognizer` claim 机制未移植，Vue 在纵向意图成立后
   `preventDefault`；「claim 失败交还页面」的判定不存在（行为等价于接管后不可取消）。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Toast/Toast.test.ts  # 25/25 ✅
node scripts/parity/parity-dom.mjs Toast ToastViewport                          # 10/10 ✅
node scripts/parity/parity-css.mjs Toast                                        # keys 26 · ✅26 · ❌0
node scripts/audit-contract.mjs                                                 # 6 件套 ✅
```

## 一致性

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
1. **MediaTheme 运行时测色 / MediaDarkPage 未移植（TEMP-PENDING，G16）**
     （`invertedSideIn` 用主题解析后的填充色 + on-color 对比度；水合首帧 system 模式取
     light 页面的那一侧；主题缺失时回退 `isError || mode==='light' ? 'dark' : 'light'`）。
     差异仅在于首帧之后不会重新测量卡片实际绘制颜色、深色页无 `data-astryx-media-dark-page`
     首屏优化。影响：换非常规主题（inverted 底色不是深色）时，客户端不会自动纠正文字侧。
  2. **callerTheme 未移植**：官方兜底视口在 toast 条目里记录调用点 `Theme` 并回放；
     Vue 兜底视口挂在 `<body>`，继承根主题 CSS 变量，但不解析调用点 `<Theme>` 作用域令牌。
     影响：在嵌套 `<Theme>` 内发起的 toast，其兜底视口按页面根主题渲染。
  3. **i18n**：已接线。`registerEnglishFallback(Toast.generated)` + `useComponentTranslator()`；
     关闭按钮 `aria-label` = `t('@astryx.toast.dismiss')` = `Dismiss notification`。
     视口 `aria-label` = `t('@astryx.toast.viewport')` = `Notifications`（在 `ToastViewportHost`
     解析，兜底视口同样生效，见 `ToastViewport` 报告）。无 Provider 时英文回退，DOM 不变。
  4. **`useAnnounceRenderedText` 以等价 DOM 读取实现**：组件 body/自定义 `renderContent`
     在渲染后读取 `textContent`（自定义布局先克隆并移除交互控件，与官方排除选择器一致）
     再写共享 live region；仅在视口传入 `announce` 时生效，内联 Toast 不播报（同官方）。
5. **手势宿主未移植（TEMP-PENDING，W10-A06：`PanGestureRecognizer` 已落地，宿主待接线）**
     的 claim 语义 → Vue 在纵向意图成立后 `preventDefault` 接管；「claim 失败交还页面」的
     判定不存在。阈值、方向、拖动变量、flick 判定逐条照抄。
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
> 官方 `useSurfaceMediaMode` 运行时测色 / `MediaDarkPage` 首屏优化仍按上文「已登记偏差 1」保持
> 缺口（G16），与 L5 首帧判定无关。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。