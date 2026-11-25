# Thumbnail（缩略图预览卡）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Thumbnail/Thumbnail.tsx)
> `src/Thumbnail/Thumbnail.tsx`（579 行）+ `Thumbnail.doc.mjs` + `index.ts`。
> 一致性报告：[docs/parity/Thumbnail.md](../../../../../docs/parity/Thumbnail.md)。

方形图片附件预览：加载中显示骨架屏/上传遮罩，成功显示图片，失败/无图显示占位剪影；
可选覆盖式删除按钮、可选点击打开（灯箱）与 Tooltip。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Thumbnail.vue` | SFC + `<style>`（含 0-DOM 的 Tooltip 条件包裹组件） |
| `Thumbnail.types.ts` | `ThumbnailProps` |
| `Thumbnail.fixtures.ts` | 10 条 fixtures |
| `Thumbnail.test.ts` | 18 个用例（图片/回退/交互/删除/可访问名/样式契约） |
| `index.ts` | 导出组件与类型 |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `src?: string` | `src` | 加载/成功/失败三态 |
| `alt?: string` | `alt` | 省略 → 装饰性（`alt=""` + `role="presentation"` + `aria-hidden`） |
| `label?: string` | `label` | Tooltip 文本 + 可访问名（`label — alt`） |
| `onRemove?: (e) => void` | `onRemove`（函数 prop） | 保留官方原生事件签名；点击 stopPropagation；`@remove` 不额外声明（避免与同名监听重复调用） |
| `onClick?: (e) => void` | `onClick`（函数 prop） | 提供时渲染 Open 按钮（`aria-label="Open {name}"`） |
| `isLoading?: boolean` | `isLoading` | 无 src → Skeleton；有 src → 图片 + 上传遮罩 Spinner |
| `isDisabled?: boolean` | `isDisabled` | 根 `opacity: 0.5` + `pointer-events: none`；按钮 `aria-disabled` |
| `showRemoveOn?: 'hover' \| 'always'` | `showRemoveOn` | hover：悬停/键盘聚焦显示，粗指针常显 |
| `xstyle` | `xstyle` | 合并进根元素内联样式 |

## DOM / 回退契约

```html
<div role="group" aria-label="a.png — A" class="astryx-thumbnail">
  <div class="astryx-thumbnail__image-container">
    <img src="/a.png" alt="A" class="astryx-thumbnail__image" />
    <div class="astryx-thumbnail__inset-border"></div>
  </div>
</div>
```

- 三态：`isLoading && !src` → Skeleton（radius 2）；`isLoading && src` → 图片 + 上传遮罩（Spinner sm/onMedia）；
  `(!isLoading && !src) || error` → 占位剪影 SVG（官方 24×24 path 逐字符）；无 `alt` → 装饰性图片；
- 可交互：Open 按钮铺满容器（焦点环由容器 `:has(:focus-visible)` 绘制）；
- 删除按钮走真实 `Button`（secondary/sm/icon-only）+ fixed `--color-overlay` 刮层 + `--color-on-dark` 图标；
  点击 stopPropagation，禁用时压住 Enter/Space；
- `usePressFeedback` 触摸按压模型：可交互容器带 `data-astryx-pressable`，`::after` 层按 `data-astryx-press` 绘制。
- 删除按钮复用布局保持式显隐，上传遮罩由共享忙碌播报处理。查看和删除的可访问名称读取当前语言目录。

## 已登记偏差

内部样式使用 Vue 组件内部类。开发期通过 `useDevWarning` 提醒调用方为缩略图提供可访问名称。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Thumbnail  # 18/18 ✅
node scripts/parity/parity-dom.mjs Thumbnail                         # 10/10 ✅
node scripts/parity/parity-css.mjs Thumbnail                         # keys 12 · ✅10 · ⚠️2 · ❌0
```
