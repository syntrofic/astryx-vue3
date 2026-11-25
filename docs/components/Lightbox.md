# Lightbox

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Overlay / Lightbox · 官方源码 `Lightbox`（4586 行）

A fullscreen overlay for viewing images and videos at full resolution. Supports single-item and gallery modes with prev/next navigation and swiping, optional zoom and pan for images, and native video controls.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `isOpen` | `boolean` | ✅ | `` | Whether the lightbox is open. |
| `onOpenChange` | `(isOpen: boolean) => void` | ✅ | `` | Callback when the lightbox open state changes: the Close button, Escape, a tap beside the media, or, on a phone or tablet, dragging a photo down from its fitted size. |
| `media` | `LightboxMedia \| LightboxMedia[]` | ✅ | `` | Media to display. Pass a single object for one item, or an array for gallery mode with prev/next navigation (on a phone or tablet, a swipe moves between items too). Each item is {src: string, alt: string, caption?: ReactNode, type?: 'image' \| 'video'}; type defaults to 'image', and zoom/pan is disabled for 'video'. |
| `index` | `number` |  | `` | Current index in gallery mode (when media is an array). |
| `onIndexChange` | `(index: number) => void` |  | `` | Callback when the gallery index changes: prev/next, the arrow keys, or a swipe. |
| `hasZoom` | `boolean` |  | `false` | Enable zoom (images only): pinch (or ctrl-wheel), or double-tap or double-click to zoom in at that point and back; Enter/Space/+/- zoom 2× about the centre and back, and 0 returns to the fitted size. When zoomed, drag or scroll a trackpad to pan, or use arrow keys; on a phone or a tablet, the pan has momentum. |
| `defaultIndex` | `number` |  | `0` | Initial image index in gallery mode for uncontrolled usage. |
| `hasAutoPlay` | `boolean` |  | `false` | Automatically start video playback when a video media item is shown. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization. Must be stylex.create() value. |

**关键词**：`lightbox`、`image`、`video`、`viewer`、`gallery`、`zoom`、`fullscreen`、`media`、`photo`、`preview`

## Vue 用法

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
  （pinch / ctrl-wheel / 双击 / 惯性回弹 / 拖拽关闭 / UIKit 分页 / Reduce Motion 交叉淡化）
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
| `motionEngine.ts` | 本目录私有最小动画内核（spring 闭式解 + rAF 呈现 + 伪元素 CSS 变量 + Reduce Motion 交叉淡化） |
| `usePager.ts` | 官方 `hooks/usePager` 的 UIKit 分页最小等价（分页常量 / 积分器 / 释放规则 / 橡皮筋 / 轨道 translate / 缩放态边缘交接 / `onSettle`） |
| `Lightbox.test.ts` | 契约/行为 29 用例（SSR、dialog、a11y、关闭栈、焦点、画廊、caption、视频） |
| `Lightbox.zoom.test.ts` | 缩放 18 用例（zoomStage 纯几何 12 + jsdom 手势 6） |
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
- `composables`：`useScrollLock`、`useFocusRegionContainment`、`useAnnounce`、`useMediaQuery`。
- `components/VisuallyHidden`：官方 Lightbox **不直接**渲染它；它经 `Button`/`Link` 内部参与
  （按钮的 `role="status"` 播报区等）。为保持 DOM parity，本组件不额外插入 VisuallyHidden。
- **不**使用 `<Layer>` 组件本身：官方与 Dialog/Drawer 一样用原生 `<dialog>` 顶层渲染，
  不走 Layer 的定位/Teleport；只复用 Layer 的 hooks（与 `components/Dialog/README.md` 同一决策）。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

- **缩放/手势内核已移植**（`zoomStage` + `useZoomCore` + `useZoomStage`，纯几何逐行对齐）：
  pinch、ctrl-wheel、UIKit 双击、触摸 pan 惯性/回弹、拖拽关闭（分层淡出 + 属性）、
  换页复位、键盘缩放/平移。已登记偏差：
  - 动画走本目录 `motionEngine`（rAF + 内联样式），官方是 WAAPI 合成器烘焙关键帧；
    `::backdrop` 不透明度用对话框 CSS 变量 + 注入回退规则（SFC 样式未改）。
  - gesture recognizers 以本地 pointer-events 状态机最小等价实现（无 gesture arena /
    recognizer 竞争 / 双指 tap 细节）。
  - pinch 越界回弹已从释放时的 scale 速度起弹（约 100ms 窗口采样；取消为 0）。
  - 非 ctrl 触控板平移最小实现（结束回弹、无惯性）；鼠标滚轮分档不接（与官方同）。
  - Reduce Motion 已实现官方策略子集：触摸释放/粗指针下位移在透明度 0 时落值，
    只播 200ms 的 opacity 交叉淡化；主题 motion tempo 未应用。
  - 无布局引擎（SSR/jsdom）时 measure 用 1×1 兜底几何，使键盘/双击仍能切换 `aria-pressed`。
- **Pager 已移植**（`usePager.ts`，官方 `hooks/usePager` 的最小等价）：40pt 页间距、
  跟手位移 + 越界橡皮筋、UIKit 释放规则（300px/s flick / 过半翻页 / 回拖取消 / 最多
  一页）、UIKit 分页积分器落定、`onSettle` 清理邻页照片 transform、受控换页 300ms
  正弦滑动（细指针瞬时）、缩放照片到边后手势交给 pager。仍缺：官方 85ms catch 停顿、
  resize 期间 retarget、trackpad 滑动窗口、gesture arena 竞争。
- **TEMP-PENDING：caption 测量子系统**（官方 `useTruncation` + `observeResizeAfterLayout` +
  `captionTogglePlaceShown` / `captionTextBesideToggle` 动态行数与宽度）：Vue 版用
  `scrollHeight > clientHeight` 判定是否截断（无布局引擎时保持「未截断」，与官方 SSR 一致），
  仅维护 `aria-expanded`/`aria-controls` 与 more/less 文案；行数占位、toggle 宽度浮层、
  打开态滚动检测未移植。对应 CSS 变量规则已留位（`--astryx-lightbox-caption-lines` 等）。
- **TEMP-PENDING：i18n**：官方 `useComponentTranslator` + `i18n/generated-english/Lightbox`
  未接入（i18n 子系统由 Wave 6 另一个任务移植）；Vue 版固定英文文案，key 与官方一致。
- **TEMP-PENDING：ModalAnnounceProvider / LayerContentBoundary / layerClickBoundary**：
  画廊播报走页面级 polite region（`useAnnounce`），未路由进 modal 内的 live region；
  点击边界只保留 `data-astryx-layer-root` 标记（与 Dialog/Drawer 同一裁剪）。
- **焦点返回链简化**：官方 `utils/focusReturn`（track/restore/repair、input 模态光环、
  trigger→anchor 兜底、第二 document）未移植；Vue 版为「记录 activeElement + 关闭/卸载恢复」。
- **触摸命中区**（`useTouchHitArea` 的 44px 扩展）未移植。
- 页面索引为受控时，父组件拒绝换页不会回弹动画（官方 pager 会 spring 回原位）；
  pager 与 zoomStage 的指针分流按水平轴 + 缩放边缘规则（无 gesture arena）。

## 一致性

# Lightbox 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` `src/Lightbox/Lightbox.tsx`（2713 行）+ `useLightbox.tsx`（157）+
  `useZoomCore.ts`（478）+ `useZoomStage.ts`（752）+ `zoomStage.ts`（472）+ `index.ts` +
  `Lightbox.doc.mjs` / `useLightbox.doc.mjs`
- Vue 实现：`packages/core/src/components/Lightbox/`（`Lightbox.vue` / `Lightbox.types.ts` /
  `LightboxControl.vue` / `LightboxCaptionNode.ts` / `useLightbox.ts` / `zoomStage.ts` /
  `useZoomCore.ts` / `useZoomStage.ts` / `motionEngine.ts` / `Lightbox.fixtures.ts` /
  `Lightbox.test.ts` / `Lightbox.zoom.test.ts` / `index.ts` / `README.md`）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（契约级 + 缩放内核 + UIKit 分页 + Reduce Motion
  交叉淡化已移植；手势竞争/retarget 等细节见偏差）**
- 覆盖：fixtures **20** 条：default / closed / no-media / single-in-array / no-alt / className /
  caption / long-caption / gallery（中）/ gallery-first / gallery-last / gallery-default-index /
  gallery-index-out-of-range / gallery-captions（混合）/ video / video-autoplay / gallery-videos /
  zoom / zoom-gallery / zoom-caption
- 缩放内核文件：`zoomStage.ts`（纯几何，逐行移植）+ `useZoomCore.ts`（舞台/键盘/core API）+
  `useZoomStage.ts`（pinch / ctrl+wheel / 双击 / 惯性回弹 / 拖拽关闭）+ `motionEngine.ts`
  （**W10 起为共享 `packages/core/src/motion/animator` 的兼容适配层**，不再有私有内核；含
  Reduce Motion planner / 主题 tempo / WAAPI 合成器路径）+ `usePager.ts`（UIKit 分页：
  分页常量 / 积分器 / 释放规则 / 橡皮筋 / 轨道 translate / 缩放态边缘交接）+
  `Lightbox.zoom.test.ts` / `Lightbox.pager.test.ts`

## 自动化结果（2026-11-24）

- `node scripts/parity/parity-dom.mjs Lightbox`：**fixtures ✅ 20 / ❌ 0 · 组件 1/1**
- `node scripts/parity/parity-css.mjs Lightbox`：
  **keys 43 · ✅ 39 · ⚠️ 4 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
  - ⚠️（ADR-4 已批准模式，4 个均为官方动态样式 → 类规则 + 内联变量）：
    `captionTogglePlaceShown`（`-webkit-line-clamp` / `inline-size`）、
    `captionTextBesideToggle`（`padding-inline-end`）、`position`（`inset-inline-start`）。
    官方编译产物同为「类 + 内联 CSS 变量」：Vue 版页面元素内联
    `--astryx-lightbox-page-offset: calc(i * (100% + 40px))`，L2 归一化后变量数量/值一致。
- `node_modules/.bin/vitest run packages/core/src/components/Lightbox`：**59/59 ✅**
  （`Lightbox.test.ts` 29 + `Lightbox.zoom.test.ts` 18：zoomStage 纯几何 12 + jsdom 手势 6
  + `Lightbox.pager.test.ts` 12：分页纯函数 7 + jsdom 拖拽翻页/受控滑动/Reduce Motion
  交叉淡化/单张无 pager 5）
- `node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json`：本目录严格模式错误
  **0**（修复前 8 条 error，见下「严格模式类型修正」）；并行期间全仓其它目录的临时报错
  （CheckboxList / DropdownMenu probe / Indicator 等）属**非本人范围**。

## 严格模式类型修正（2026-11-24）

本轮把 `vue-tsc` 严格模式（`strict` + `noUncheckedIndexedAccess`）下属于本目录的 8 条 error 清零；
全部按「官方真实输出 + 既有类型面」改绑定表达式，**没有** `as any` / `@ts-ignore` / 放宽公开类型：

| 位置 | 根因 | 修法 |
| --- | --- | --- |
| `Lightbox.vue` 分页页元素 `inert` | 绑定 `''`：空串不在 Vue 的 `Booleanish`（`boolean \| 'true' \| 'false'`）里 | `:inert="i !== index ? true : undefined"`，与官方 JSX `inert={i !== index ? true : undefined}` 同形。DOM 属性值两侧解析后同为 `""`（CSR `inert=""`；SSR 官方 `inert=""` / Vue 裸 `inert`），L2 归一化一致 |
| `Lightbox.vue` `<video controls>` | 布尔属性绑 `''`，同 `Booleanish` 类型错误 | `:controls="true"`（官方 JSX 布尔 `controls`）；React SSR `controls=""` ≡ Vue SSR 裸 `controls` |
| `Lightbox.vue` `<video :autoplay>` | 条件绑定写成 `'' : undefined` | `:autoplay="cond ? true : undefined"`（官方 `autoPlay={cond}`；`true` 输出、`false`/`undefined` 不输出） |
| `Lightbox.vue` caption 节点 | `mediaArray[i]` 在 `noUncheckedIndexedAccess` 下可能 `undefined`；父级 `v-if` 的窄化不跨 DOM 层级传播到子元素属性 | `mediaArray[i]?.caption`（`pageIndexes` 已保证 `i` 在 `[0, len)` 内；官方同位置直接取 `mediaArray[i].caption`） |
| `Lightbox.vue` 键盘平移 | `KEYBOARD_PAN_OFFSETS[event.key]` 被索引访问两次，第二次未被控制流窄化 | 先取局部 `const panOffset = KEYBOARD_PAN_OFFSETS[event.key]`，判 `!== undefined` 后解构 |
| `LightboxControl.vue` `icon` prop | 声明为 `string`，不满足 Icon/IconButton 的 `IconName \| NamespacedIconName \| IconType` | 改为官方 `ComponentProps<typeof Icon>['icon']` 的等价联合（`import type` 自 `../Icon` 公开入口），类型面与官方一致而非收窄成三个字面量 |
| `useLightbox.ts` `h(Lightbox, props)` | `lightboxProps` 声明为 `Record<string, unknown>`，无法匹配 `h` 的组件 props 重载 | `Lightbox.types.ts` 新增 `LightboxElementProps = LightboxProps & {onOpenChange?, onIndexChange?}`，`UseLightboxReturn.lightboxProps` 由宽松的 `Record<string, unknown>` **收窄**为该类型（Vue 增补导出，见 `index.ts`） |

## DOM / 结构对照

| 官方 DOM | Vue 版 | 结果 |
| --- | --- | --- |
| 根 `<dialog class="astryx-lightbox" data-astryx-layer-root aria-label=…>`（无 `role`/`aria-modal`） | 同左；`showModal()` 提供隐式 role 与模态语义 | ✅ |
| `<div data-astryx-media="dark">`（MediaTheme `display:contents`） | 复用 `theme/MediaTheme`（官方同名组件） | ✅ |
| `[data-lightbox-chrome]` × 2（close+prev / next+counter） | 同左，层级与顺序一致 | ✅ |
| `[data-lightbox-media]` > imageWrapper > track > `[data-lightbox-page][data-current]` > `[data-lightbox-page-media]` > img/video | 同左；非当前页 `inert` + `aria-hidden="true"`，邻页 `alt=""` | ✅ |
| 分页位置：官方 StyleX 动态样式内联 `--x-insetInlineStart: calc(i * (100% + 40px))` | 内联 `--astryx-lightbox-page-offset: calc(i * (100% + 40px))`（变量名不比较、值一致） | ✅ |
| caption：`[data-lightbox-caption]` > captionBody > Text(caption) + Link(more/less) | 同左；只有当前页带 id；非当前页 toggle 不渲染 | ✅ |
| zoom 目标：当前页 `[data-lightbox-page-media]` 上 `role=button tabindex=0 aria-pressed aria-label="Zoom"` | 同左；`aria-pressed` 初始 `"false"` | ✅ |
| 有 zoom 时控件包在 backing `<span>` 内（`place + controlBacking`） | 同左；图标颜色/镜像用内部类（官方为 stylex 类，归一化忽略） | ✅ |
| `media` 为空时官方 `return null` | 同样不渲染 `<dialog>` | ✅ |

## a11y / 焦点 / 关闭行为对照

| 官方行为 | Vue 版 | 结果 |
| --- | --- | --- |
| 原生 `<dialog>` + `showModal()`：top layer / 页面 inert / `::backdrop` | 同左；jsdom/旧浏览器回退 `open` 属性 + 手动首焦点 | ✅ |
| Escape 走共享关闭栈（`useLayerDismissal`，一次一层；IME 保护） | 复用 Layer 的关闭栈 | ✅ |
| `cancel`：先 `preventDefault`，再按关闭栈规则应答 | 同左；调用方 `onCancel` 优先（与官方 `{...props}` 顺序一致） | ✅ |
| Close 按钮 / 遮罩点击 → `onOpenChange(false)` | 同左（遮罩判定为官方 `isClickOutsideMedia` 简化版） | ⚠️ 见偏差 2 |
| 焦点包含（Tab 不出 dialog） | 复用 `composables/useFocusRegionContainment` | ✅ |
| 关闭/卸载时焦点返回 opener | 记录 `document.activeElement`，关闭恢复；卸载且焦点丢失时恢复 | ⚠️ 见偏差 1 |
| 导航按钮 `aria-label` = Previous / Next / Close；边界 `aria-disabled="true"` 且保持挂载 | 同左（IconButton `isDisabled`） | ✅ |
| 方向键跟随渲染方向（RTL 镜像） | 运行时 `getComputedStyle(dialog).direction`，与官方 `isRtlElement` 同语义 | ✅ |
| caption `aria-expanded` / `aria-controls`，dialog `aria-describedby` | 同左（id 由 `useLayerId` 生成，L2 归一化后引用关系一致） | ✅ |
| 视频：`aria-label=alt`、`controls`、`preload`（当前 `auto` / 邻页 `metadata`）、`autoplay` 条件 | 同左；翻页/关闭暂停非当前页视频 | ✅ |
`useAnnounce` 页面级 region（**TEMP-PENDING（G12：ModalAnnounceProvider/modal live region 未移植）**）
| 缩放：pinch / ctrl-wheel / 双击 / 惯性回弹 / 拖拽关闭 | **已移植** `useZoomCore` + `useZoomStage` + `zoomStage`：双指 pinch（越界 give + 回弹、保持指下点不动）、ctrl+wheel 虚拟 pinch（span 100 / `e^(−dy/100)`）、UIKit 双击（aspect-fill 至少 2×、已缩放回适配）、触摸 pan 惯性（UIScrollView 0.998 衰减 + 到边回弹）、拖拽关闭（照片跟手缩小 + 遮罩/控件分层淡化 + `data-zoom-dismissing` / `data-zoom-dragging`）、换页复位；键盘 `+`/`=`/`-`/`0` 与缩放态方向键平移保留 | ✅（动画主线程等偏差见下） |
| 触摸滑动翻页（`usePager`） | **已移植** `usePager.ts`：40pt 页间距、跟手位移 + 越界橡皮筋、UIKit 释放规则（300px/s flick / 过半翻页 / 朝起点回拖取消 / 最多一页）、UIKit 分页积分器落定、`onSettle` 清理邻页照片 transform、受控 index 变化 300ms 正弦滑动（细指针瞬时）、缩放照片到边后把手势交给 pager | ✅（细节见缩放偏差 3） |

## 已登记偏差

1. **焦点返回链简化**：官方 `utils/focusReturn`（`focusForLastInput` / `trackLayerFocus` /
   `restoreLayerFocus` / `prepareFocusReturnOnRemoval`、input 模态光环、trigger→anchor 兜底、
   第二 document）未移植；Vue 版为「记录 `document.activeElement` + 关闭恢复 + 卸载修复」。
   影响：多 document（iframe/PiP）与嵌套层的极端焦点归属；常规「打开/关闭还给 opener」已对齐并有测试。
2. **遮罩点击判定简化**：官方 `isClickOutsideMedia` 读取 photo 盒的行/列、caption 盒与行间空白，
   并叠加上一次按下的落点；Vue 版保留 `target` 判据 + photo/caption/band 矩形判定，
   缺少「按下点 vs 释放点」双点校验与指针型判定的完整分支。影响：主流程（点旁白/空白关闭、
   点照片不关）一致；极端按下/抬起跨边界手势可能多关一次。
3. **caption 测量子系统未移植**：官方 `useTruncation` + `observeResizeAfterLayout` +
   `captionTogglePlaceShown(width, lines)` / `captionTextBesideToggle(width)` 的行数/占位/滚动
   检测未实现；Vue 版用 `scrollHeight > clientHeight` 判定「是否截断」，无布局引擎（SSR/测试）
   时保持未截断（与官方 SSR 一致），打开态保留 clamp 结论使 toggle 不卸载。
   影响：真实浏览器中「more」出现的阈值与占位排版可能与官方有 1 行级差异；
   对应动态 CSS 规则已按官方声明留位，仅未被激活。
4. **i18n 未接入**：官方 `useComponentTranslator` + 英文 fallback 生成物；Vue 版固定英文文案
   （key 与官方一致：`@astryx.lightbox.*`）。等 i18n（InternationalizationProvider）子系统落地后替换。
5. **ModalAnnounceProvider / LayerContentBoundary / layerClickBoundary**：
   画廊切换播报写入页面级 polite region，而非「模态 dialog 内」的 live region；
   层内浮层的 surface-scoped context 复位未移植；点击边界只输出 `data-astryx-layer-root` 标记
   （与 Dialog/Drawer 的同一裁剪）。
6. **触摸命中区**：测量内核已移植（`docs/parity/composables.md` §5），但 Lightbox 的
   caption toggle 尚未接线（TEMP-PENDING，G23：Lightbox 触摸呈现/gesture arena 未接线）；
   `aria-expanded` 的 toggle 仍可点，小屏命中面积暂小于官方。

## 缩放内核的已登记偏差（本轮新增）

1. **动画内核**：官方 `motion/animator`（5209 行）把 spring 采样成 WAAPI 关键帧在合成器播放；
   Vue 版同一份共享 animator（W10 起；浏览器支持 WAAPI 时同样烘焙关键帧进合成器，否则 rAF）。
   `Lightbox/motionEngine.ts` 只是旧调用形状的适配层（零消费者改动）；`::backdrop` 不透明度写成对话框上的
   CSS 变量 + 注入回退规则消费（SFC 样式未改，parity:css 不新增 ⚠️）。
2. **gesture recognizers → pointer-events 状态机**：官方 Pinch/Pan/Tap/LongPress + GestureHost
   （约 6000 行，含 gesture arena、滚轮分流、双指 tap 细节）；Vue 版本地状态机实现单/双指、
   鼠标/笔拖拽、ctrl+wheel、350ms/45px 双击判定、10px pan hysteresis、moving-photo catch。
   触摸轨迹行为一致，边缘同时手势的竞争（例如嵌套滚动）未复刻。
3. **Pager 为最小等价**：官方 `hooks/usePager.ts`（1801 行）依赖 gesture arena /
   WAAPI 动画器 / retarget / trackpad 窗口；Vue 版 `usePager.ts` 保留其可观察语义
   （见上表），但：手指按住落定中的轨道不享受官方 85ms catch（按下即停）；
   resize 期间落定不重建曲线（立即归位）；无 trackpad 滑动窗口与 loop；
   与 zoomStage 的指针分流靠水平轴 + 缩放边缘规则，而非手势竞争（gesture arena）。
4. **pinch 越界回弹的初速度**：✅ 已按官方从 pinch 释放的 scale 速度起弹
   （`useZoomStage` 采样约 100ms 的 shown scale 速度传给 `settleTo({scaleVelocity})`；
   取消的手势为 0）。
5. **非 ctrl 触控板滚动平移**：最小实现（结束回弹、无惯性）；鼠标滚轮分档不接（与官方同）。
6. **Reduce Motion**：✅ 已走共享 `motion/reducedMotionPlan`（含借用样式表 opacity / dip joins）：触摸释放或粗主指针下，
   位移在元素透明度为 0 时落值，只播 200ms 的 opacity「淡出 → 落值 → 淡入」交叉淡化；
   细指针/非触摸释放仍直接落值。本组件用于缩放落定、分页落定与受控换页。
7. **motion tempo**：✅ 共享 animator 对每个 spring 调 `resolveMotion`，主题 `--_astryx-motion-tempo` 生效。
8. **无布局引擎兜底**：SSR/jsdom 里 measure 用 1×1 兜底几何，使键盘/双击仍能切换
   `aria-pressed`；真实浏览器始终用实测盒。
9. **ResizeObserver**：旋转/尺寸变化时保持中心点与屏幕尺寸（逐行移植 `transformForResize`），
   观察 track 的尺寸；观察器为本地 `ResizeObserver`。

## 未覆盖 / 后续（GAP 依赖见 docs/09-known-gaps.md 与 docs/parity/temp-pending-triage.md）

- **Pager 的细分语义**：catch 停顿（85ms）、resize 期间 retarget、trackpad 滑动窗口、
  loop（本组件无 loop）、手势 arena 的竞争与滚轮分流（见偏差 3）。
- **caption 行数/占位/滚动**（见偏差 3）。
- **i18n**（见偏差 4）、**ModalAnnounceProvider**、**LayerContentBoundary / layerClickBoundary**、
  **focusReturn 回链**、**Lightbox caption toggle 的 useTouchHitArea 接线**（内核已移植）。
- 官方 `MediaTheme mode="auto"` / `MediaDarkPage`：Lightbox 固定 `dark`，与官方一致，无需覆盖。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。