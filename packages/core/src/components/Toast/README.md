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
| `useToastGesture.ts` | 共享 pan 仲裁，以及 touch/pen 位移和关闭阈值 |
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
| `body: ReactNode`（必填） | `body: ToastContent` + **默认插槽** | 接受文本、VNode、嵌套节点数组或组件。默认插槽优先。 |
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

## 与 LayerProvider 的集成

LayerProvider 可通过注册表自动挂载 ToastViewport。显式视口仍读取 LayerProvider 的默认
位置、显示数量和边距。顶层宿主随所属文档的活动模态出口移动，并还原宿主内焦点。

## 已登记偏差

1. **表面明暗**：首帧根据主题与页面模式解析，挂载后按实际表面重新测色，并使用
   `MediaDarkPage` 的首帧深色页面路径。
2. **调用方主题**：兜底视口按行回放调用点的响应式 Theme，覆盖现有行时保留主题边界。
3. **popover 能力探测**：官方无条件写 `popover="manual"`；Vue 版在运行时确认
   `showPopover` 存在后再写（jsdom/老浏览器有 `[popover]{display:none}` UA 规则但无
   API，无条件写会永久隐藏视口）。真实浏览器行为与官方一致。
4. **顶层视口焦点**：F6、模态出口换宿主、行移除后的焦点归还使用视口所属文档。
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
