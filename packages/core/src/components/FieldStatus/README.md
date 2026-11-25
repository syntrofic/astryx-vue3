# FieldStatus（字段状态消息框）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/FieldStatus/)
> `FieldStatus.tsx`（263 行）、`useFieldStatusAnnouncement.ts`（45 行）、`index.ts`（37 行）、
> `FieldStatus.doc.mjs`；入场动画来自 `src/hooks/useEntryAnimation.ts`。
> 一致性报告：[docs/parity/FieldStatus.md](../../../../../docs/parity/FieldStatus.md)。

字段的状态消息：`attached` 贴在输入框下方（与上方控件重叠、背景伸到控件下半部后面），
`detached` 独立成块并带状态图标。消息通过常驻 live region 播报（error assertive，其余 polite）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `FieldStatus.vue` | SFC：根 `<div class="astryx-field-status" data-type data-variant>`；detached 分支渲染图标 |
| `FieldStatus.types.ts` | `FieldStatusProps` / `FieldStatusVariant` / `FieldStatusVariantMap`（可扩展） |
| `FieldStatus.fixtures.ts` | 8 条 fixtures（3 type × 2 variant + deprecated tooltip + 长消息换行） |
| `FieldStatus.test.ts` | 15 用例：结构/枚举/图标/live region 播报/attrs/样式契约 |
| `useFieldStatusAnnouncement.ts` | 官方播报时机（挂载即播报 + 消息/类型变化再播报） |
| `useEntryAnimation.ts` | 入场动画（TEMP-PENDING motion：内部类 + 可读 keyframes） |
| `entryAnimation.css` | slideDown、slideUp、fadeIn、scaleIn 关键帧和动画声明，由组件样式引入 |
| `index.ts` | 官方导出集合 + Vue 增补（`useFieldStatusAnnouncement` / `useEntryAnimation`） |
| `README.md` | 本文件 |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `type: 'warning' \| 'error' \| 'success'` | 同名 | 反射 `data-type`；错误用 assertive 播报 |
| `message: string` | 同名 | attached 直接作为文本；detached 在 content span 内 |
| `variant?: 'attached' \| 'detached' \| 'tooltip'` | 同名，默认 `attached` | `tooltip` 和主题自定义变体使用独立消息框布局。只有 `detached` 显示图标。 |
| `id` / `aria-*` / `data-*` / 事件 | attrs 透传 | 根元素（Field 用 `status.messageID` 传 id） |
| `xstyle` | `xstyle`（普通 CSS 对象/数组） | 合并进根元素内联样式 |
| `ref` | 组件实例的 `el` | 消息框根元素 |

## DOM 契约（parity:dom 8/8 ✅）

```html
<!-- attached：只有消息文本，没有图标（状态图形在上方控件上） -->
<div class="astryx-field-status" data-type="error" data-variant="attached">This field is required</div>

<!-- detached -->
<div class="astryx-field-status" data-type="warning" data-variant="detached">
  <span class="astryx-field-status__content">
    <span class="astryx-field-status__icon">
      <span aria-hidden="true" data-type="warning"
            class="astryx-icon astryx-icon__wrapper astryx-field-status-icon"
            data-size="sm" data-color="inherit"><svg …></svg></span>
    </span>
    <span>warn</span>
  </span>
</div>
```

- 稳定类 `astryx-field-status` + `data-type` / `data-variant`（官方 `themeProps('field-status', {type, variant})`）；
- detached 图标是官方声明的**同元素主题 target**：`astryx-field-status-icon` 类 + `data-type` 落在
  `Icon` 的 span 上（官方 `themeProps('field-status-icon', {type})` 展开到 Icon）；
- 不输出 `role`/`aria-live`：播报走常驻 live region（官方设计）；
- forced-colors 下 `outline-*: CanvasText` 边界原样保留。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 / 替换时机 |
| --- | --- | --- |
| 入场动画实现 | Vue 3.5 | `useEntryAnimation` 返回 CSS 类名。四种预设使用官方关键帧、时长和缓动。系统启用减少动态效果时关闭动画。 |
| hydration 动画判定 | Vue 3.5 | 水合时 setup 已绑定 VNode DOM，不添加动画类。首帧后的普通客户端挂载使用入场类。 |

## 示例

```vue
<script setup lang="ts">
import {FieldStatus} from '@syntrofic/core/FieldStatus';
</script>

<template>
  <FieldStatus type="error" message="This field is required" />
  <FieldStatus type="warning" message="This will be visible to others" variant="detached" />
  <FieldStatus type="success" message="Saved" id="email-status" />
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/FieldStatus   # 15 passed
node scripts/parity/parity-dom.mjs FieldStatus                          # 8 fixtures ✅
node scripts/parity/parity-css.mjs FieldStatus                          # keys 8 · ✅ 8 · ❌ 0
```
