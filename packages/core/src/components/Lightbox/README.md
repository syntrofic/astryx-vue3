# Lightbox — 全屏媒体查看器

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Lightbox/`
  （`Lightbox.tsx` 2713 行 + `useLightbox.tsx` 157 + `useZoomCore.ts` 478 + `useZoomStage.ts` 752 +
  `zoomStage.ts` 472 + `index.ts` + `Lightbox.doc.mjs` + `useLightbox.doc.mjs`）
- Vue 实现：本目录
  （`Lightbox.vue` / `Lightbox.types.ts` / `LightboxControl.vue` / `LightboxCaptionNode.ts` /
  `useLightbox.ts` / `ZoomCore`+`ZoomStage`+`zoomStage` / `motionEngine` / `usePager` /
  `Lightbox.fixtures.ts` / `Lightbox.test.ts` / `Lightbox.zoom.test.ts` /
  `Lightbox.pager.test.ts` / `index.ts`）
- 一致性：DOM ✅（20 fixtures）/ 样式 ✅（keys 43 · ✅ 39 · ⚠️ 4 动态值 · ❌ 0）/ 行为 ✅
  （pinch / ctrl-wheel / 双击 / 惯性 coast·decay / 拖拽关闭（含无缩放）/ UIKit 分页 / Reduce Motion 交叉淡化）
- 详见 `docs/parity/Lightbox.md`。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Lightbox.vue` | SFC：`<dialog>` 表面 / 画廊页 / caption / 控件 / 键盘 / 缩放接线与全部 `@layer astryx-base` 样式 |
| `Lightbox.types.ts` | 官方 props/media 类型（`LightboxMedia` / `LightboxProps` / `useLightbox` 类型） |
| `LightboxControl.vue` / `LightboxCaptionNode.ts` | 控件按钮 / caption 节点渲染 |
| `useLightbox.ts` | 官方 `useLightbox` 的 Vue 版（触发器 props + 绑定面） |
| `zoomStage.ts` | 官方 `zoomStage.ts` 逐行移植：缩放限制、静止位置、越界让位、双击/平移、拖拽关闭、rubber band/动量/释放判定的纯几何 |
| `useZoomCore.ts` | 缩放舞台 core：测量、呈现值、settle、键盘 API、`aria-pressed` 回调、resize 保持 |
| `useZoomStage.ts` | 手势状态机：pinch、ctrl+wheel、双击/单击、触摸 pan 惯性、拖拽关闭（Photos）、`data-zoom-dragging` / `data-zoom-dismissing` |
| `motionEngine.ts` | 共享 `motion/animator` 的兼容适配层（W10 起无私有内核：WAAPI 合成器 + 主题 tempo + Reduce Motion 政策；含 `decay` 动量入口） |
| `usePager.ts` | 官方 `hooks/usePager` 的 UIKit 分页最小等价（分页常量 / 积分器 / 释放规则 / 橡皮筋 / 轨道 translate / 缩放态边缘交接 / `onSettle`） |
| `Lightbox.test.ts` | 契约/行为 29 用例（SSR、dialog、a11y、关闭栈、焦点、画廊、caption、视频） |
| `Lightbox.zoom.test.ts` | 缩放 19 用例（zoomStage 纯几何 12 + jsdom 手势 7，含 hasZoom=false 拖拽关闭回归） |
| `Lightbox.pager.test.ts` | 分页 12 用例（纯函数 7 + jsdom 拖拽翻页/受控滑动/Reduce Motion/单张 5） |

## 用法

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {Lightbox, useLightbox, type LightboxMedia} from '@syntrofic/core/Lightbox';

const photos: LightboxMedia[] = [
  {src: '/photo-1.jpg', alt: 'Coastal shoreline', caption: 'Waves at golden hour.'},
  {src: '/photo-2.jpg', alt: 'Mountain ridge'},
];

// 方式 A：受控
const isOpen = ref(false);
const index = ref(0);

// 方式 B：hook（等价官方 useLightbox）
const lightbox = useLightbox({media: photos});
</script>

<template>
  <!-- 受控 -->
  <button @click="isOpen = true">Open</button>
  <Lightbox
    v-model:is-open="isOpen"
    v-model:index="index"
    :media="photos"
    @open-change="isOpen = $event"
    @index-change="index = $event" />

  <!-- hook：触发器 a11y props + 绑定面 -->
  <img
    v-for="(photo, i) in photos"
    :key="photo.src"
    :src="photo.src"
    :alt="photo.alt"
    v-bind="lightbox.getTriggerProps(i)" />
  <Lightbox v-bind="lightbox.lightboxProps" />
</template>
```

## API 映射（官方 React → Vue）

| 官方 | Vue |
| --- | --- |
| `isOpen` + `onOpenChange(boolean)` | `isOpen` prop + `@open-change` 事件；同时 emit `update:isOpen`（`v-model:is-open`） |
| `media: LightboxMedia \| LightboxMedia[]` | 同名 prop；`caption` 的 ReactNode → 字符串/数字/VNode/组件对象 |
| `index` / `defaultIndex` / `onIndexChange` | 同名 props + `@index-change` + `update:index`（`v-model:index`）；`index` 提供即受控 |
| `hasZoom` / `hasAutoPlay` | 同名 props（默认 `false`） |
| `xstyle` / `className` / `style` | 同名 props（合并到根 `<dialog>`） |
| `ref`（转发到 `<dialog>`） | `defineExpose({el, index, isOpen, show, close})` |
| `useLightbox().element: ReactNode` | `useLightbox().lightboxProps`（推荐 `v-bind`，类型 `LightboxElementProps`）+ `element`（VNode） |
| `useLightbox().isOpen/index`（快照值） | `Readonly<Ref>`（组合式 API 惯例） |
| `useLightbox().triggerProps/getTriggerProps` | 同名字段，逐条一致（role/tabIndex/aria-haspopup/Enter·Space） |
| 其余原生属性（`aria-*` / `data-*` / `id` / 事件） | attrs 透传（调用方 `onClick`/`onKeyDown`/`onCancel` 语义见下） |

事件组合顺序与官方一致：调用方 `onClick` / `onKeyDown` 在内部 handler **之后**执行
（官方 `layerClickBoundary` 最后展开）；调用方 `onCancel` 会覆盖内部 cancel handler
（官方 `{...props}` 在 `onCancel` 之后展开）。

## 行为要点（逐条对齐官方）

- **原生 `<dialog>` + `showModal()`**：top layer、页面 inert、`::backdrop` 遮罩。
  官方**不**在 DOM 上写 `role="dialog"` / `aria-modal`——隐式 role 与 `showModal()` 的模态语义才是契约，
  Vue 版逐字符一致（多写会破坏 L2 parity）。无原生 API 的环境（jsdom）回退 `open` 属性，
  并把焦点放到查看器第一个可聚焦控件，模拟原生首焦点。
- **关闭请求**：Close 按钮、Escape（共享关闭栈 `useLayerDismissal`，一次只关栈顶）、
  `cancel`（先 `preventDefault` 再按栈规则应答）、遮罩点击，全部走 `onOpenChange(false)`。
- **焦点**：`useFocusRegionContainment` 做 Tab 包含；打开前记录 `document.activeElement`，
  关闭时恢复；打开态被卸载时若焦点丢失也还给 opener。
- **导航按钮 aria**：`aria-label="Previous"` / `"Next"` / `"Close"`；边界处保持挂载并用
  `isDisabled` 反射 `aria-disabled="true"`（不卸载，避免焦点掉到 `<body>`）。
- **方向键**：画廊在 LTR 下 `ArrowLeft/ArrowRight` 对应 prev/next，RTL 下跟随渲染方向
  （运行时读 `getComputedStyle(dialog).direction`）；缩放态下方向键改为平移。
- **caption**：两行 clamp（官方 `Text maxLines=2` + 内联 `-webkit-line-clamp`）；`more/less`
  开关维护 `aria-expanded` 与 `aria-controls`（指向 caption 容器 id）；dialog 的
  `aria-describedby` 指向当前 caption Text 的 id。
- **视频**：`aria-label=alt`、`controls`、`preload`（当前页 `auto`，邻页 `metadata`）、
  `autoplay` 仅当 `hasAutoPlay && isOpen && 当前页`；翻页/关闭时暂停非当前页视频。
- **缩放（内核已移植）**：`role="button"` + `tabindex="0"` + `aria-pressed` + `aria-label="Zoom"`
  在**当前页** photo 盒上；照片变换写在 `<img>` 的内联 `translate` / `scale` 上
  （`transform-origin: 0 0`，与官方写入形式一致）。输入面：
  - 双指 **pinch**：按指下质心缩放，界内 1:1、越界按 `overshoot` 让位（`M·(f−(f−1)M/s)`），
    释放从 `releaseTarget` 弹回 `springs.settle`；pinch 结束后剩下的手指继续 pan。
  - **ctrl+wheel**（触控板捏合）：虚拟 pinch（官方 GestureHost：span 100、每像素
    `e^(−dy/100)`），100ms 静默后落定；非 ctrl 的触控板滚动在已缩放时平移照片。
  - **双击**：手指双击（350ms/45px 判定）按 UIKit 语义放大到 aspect-fill（至少 2×、
    保持点不动、限制在舞台内），已缩放则回适配；鼠标/笔走浏览器 `dblclick`（2×）。
  - **惯性/回弹**：触摸 pan 释放按 UIScrollView 0.998 衰减滑行，到边交接弹簧回弹。
  - **拖拽关闭**：未缩放照片下拉跟手缩小（`1 − 4.91e−6·d²`），遮罩 `1 − 1.35e−5·d²`、
    控件/邻页 `1 − 0.00533·(d − 17.8)` 分层淡出；释放按 Core 的投射规则提交或弹回，
    提交后沿 `dismissPositionSpring` 离开并 `onOpenChange(false)`。舞台在拖拽期间带
    `data-zoom-dismissing`；已缩放 pan 时带 `data-zoom-dragging`（与官方属性/位置一致）。
  - **换页复位**：新媒体项回到适配尺寸（`itemKey` 语义），`aria-pressed` 同步复位；
    Esc/关闭/重新打开同样把照片、遮罩与控件恢复到静止。
  - 键盘 `+`/`=`/`-`/`0` 与缩放态方向键平移保留。
- **动态页面位置**：`--astryx-lightbox-page-offset: calc(i * (100% + 40px))`
  （官方 `zoomMedia.viewer.pageGap = 40`；官方内联 CSS 变量形态，ADR-4）。

## 复用（不重复造轮子）

- `components/Layer`：`useLayerDismissal`（共享关闭栈）、`useLayerDepth`/`provideLayerDepth`
  （层内浮层深度）、`useLayerId`（caption id，与 React 同形便于 L2 归一化）。
- `theme/MediaTheme`：官方 `<MediaTheme mode="dark">` 表面包裹层（`data-astryx-media="dark"`）。
- `components/IconButton` + `Icon`：查看器控件（ghost + sm 图标），DOM 与官方 `control()` 同形。
- `components/Text`：counter / caption（`maxLines` → 内联 `-webkit-line-clamp`）。
- `components/Link`：caption 的 more/less 开关（无 href → `<button>`）。
- `composables`：`useScrollLock`、`useFocusRegionContainment`、`useAnnounce`、`useMediaQuery`、
  `useTouchHitArea`（caption 开关的 coarse-only 44px 命中带测量）。
- `components/VisuallyHidden`：官方 Lightbox **不直接**渲染它；它经 `Button`/`Link` 内部参与
  （按钮的 `role="status"` 播报区等）。为保持 DOM parity，本组件不额外插入 VisuallyHidden。
- **不**使用 `<Layer>` 组件本身：官方与 Dialog/Drawer 一样用原生 `<dialog>` 顶层渲染，
  不走 Layer 的定位/Teleport；只复用 Layer 的 hooks（与 `components/Dialog/README.md` 同一决策）。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

- **缩放/手势内核已移植**（`zoomStage` + `useZoomCore` + `useZoomStage`，纯几何逐行对齐）：
  pinch、ctrl-wheel、UIKit 双击、触摸 pan 惯性/回弹、拖拽关闭（分层淡出 + 属性）、
  换页复位、键盘缩放/平移。已登记偏差：
  - 动画内核即共享 `motion/animator`（WAAPI 合成器 + 主题 tempo + Reduce Motion 政策），
    本目录 `motionEngine.ts` 只是旧调用形状的适配层；`::backdrop` 不透明度用对话框
    CSS 变量 + 注入回退规则（SFC 样式未改）。
  - 手势全部走共享 GestureHost/recognizers（arena 仲裁、pinch/pan/tap/long-press）；
    惯性 coast 经共享 `motion/coast` + `animator.decay` 播放（Reduce Motion 下动量
    保持运动，越界弹回标记 `isTransition` 走交叉淡化）。
  - pinch 越界回弹从释放时的 scale 速度起弹（`raw·1e-4` 步进求导；取消为 0）。
  - 拖拽关闭与缩放开关解耦（官方只读 `dismiss.isEnabled`）：hasZoom=false 的触摸
    查看器同样下滑关闭；照片元素绑定不随缩放开关门控。
  - 非 ctrl 触控板平移由共享 pan 识别器接入（连续滚轮 + 释放速度）；分档滚轮不接（与官方同）。
  - 无布局引擎（SSR/jsdom）时 measure 用 1×1 兜底几何，使键盘/双击仍能切换 `aria-pressed`。
- **Pager**（`pagerController.ts`、`usePager.ts`）：沿用官方分页控制器，复用共享手势宿主与动画器。覆盖 40px 页间距、85ms 停住落定中的轨道、连贯触控板滑动、尺寸变化接续、受控换页及拒绝回弹。换页时修复因原页设为 inert 而丢失的焦点。
- **Caption**：复用共享双行截断、尺寸及内容观察，显示和隐藏现有原生切换按钮。按钮
  的实测宽度用于末行占位，展开后较长的说明可以滚动。宽媒体块挤占末行时使用独占行。
  用 DOM `Range` 判断末行余宽，覆盖生成内容、复杂块与双向布局。占位缩短时跨帧复核。
- **i18n 与播报**：控件及缩放、翻页播报读取当前语言目录。播报发送到查看器对话框。
- **焦点**：在对话框所属文档记录 opener，关闭时恢复，卸载丢失焦点时由共享函数修复。
  翻页离开的内容变为 inert 后，只有原来在这页内的焦点会移到新一页或关闭按钮。
- **点击边界**：Vue 根元素输出层标记并保留原生事件传播。固定版在 React 合成事件层阻止外层接收。
- **触摸命中区已接线**：caption 开关复用共享 `useTouchHitArea`/`watchHitArea`
  （coarse 主指针、44px、邻居间隙一半、动画静止后测量），并在组件 CSS 中复刻
  `touchHitAreaStyles.layer` 的 `::after` 带；fine 指针不写 insets。
- Pager 与 ZoomStage 均在共享 arena/手势宿主中运行，两者通过缩放边缘规则交接（官方同构）。
