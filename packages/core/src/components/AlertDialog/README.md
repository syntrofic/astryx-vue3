# AlertDialog — 告警确认框

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/AlertDialog/`
  （`AlertDialog.tsx` 364 行、`useAlertMotion.ts` 313、`useImperativeAlertDialog.tsx`、`index.ts`、`AlertDialog.doc.mjs`）
- Vue 实现：本目录（`AlertDialog.vue` / `AlertDialog.types.ts` / `AlertDialog.fixtures.ts` /
  `AlertDialog.test.ts` / `index.ts`）
- 一致性：DOM ✅ / 样式 ✅ / 行为 ✅（触摸运动等裁剪见 `docs/parity/AlertDialog.md`）

## 用法

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {AlertDialog} from '@syntrofic/core/AlertDialog';
const open = ref(false);
async function remove() {
  await deleteItem();
  open.value = false;
}
</script>

<template>
  <AlertDialog
    :is-open="open"
    title="Delete item?"
    description="This action cannot be undone."
    action-label="Delete"
    @open-change="open = $event"
    @action="remove" />
</template>
```

## API 映射（官方 React → Vue）

| 官方 | Vue |
| --- | --- |
| `isOpen` + `onOpenChange` | `isOpen` prop + `onOpenChange` 函数 prop（`@open-change` 归一为同名 prop） |
| `title` / `description` | 同名 string props；富内容可用 `title` / `description` 插槽 |
| `cancelLabel` / `actionLabel` / `actionVariant`（默认 destructive）/ `isActionLoading` / `onAction` | 同名 props。省略 `cancelLabel` 时使用当前语言，`onAction` 支持 `@action`。 |
| `width` / `isInline` | 同名 props |
| `data-testid` | attrs 透传（Dialog 根元素显式输出；注意 Vue 对 `data-testid` prop 的 camelCase 归一） |
| `useImperativeAlertDialog` | 提供 `show(options)`、`hide()`、响应式 `isOpen` 和可渲染的 `element` |

## 行为要点

- 内部组合 `<Dialog purpose="form">`：Escape = cancel，遮罩点击不关闭，required 语义不适用（官方同）。
- `role="alertdialog"`（内联预览路径 `role="group"`，不承诺 modality）；`aria-labelledby` /
  `aria-describedby` 指向内部 h2 / span，id 由 `useLayerId` 生成（React 同形，L2 归一化）。
- 初始焦点钉在 Cancel（`data-autofocus="true"`，least destructive），不受小屏视觉顺序影响。
- 小屏（≤640px）：动作按钮 100% 宽 + 上下堆叠、动作在 Cancel 之上；SSR 为桌面布局。
- 内部复用 Layout、LayoutContent、LayoutFooter、Stack 和 Button。
- 触摸呈现由共享动画器驱动。模态在退出完成后关闭，重开时从当前呈现状态接续，底部动作支持触摸和触控笔按压滑选。

## Layer 复用

- 无直接调用：关闭栈/滚动锁/焦点/`aria-modal` 全部由内部 `<Dialog>` 提供（复用 `useLayerId` 生成 id）。
- 官方 `themeProps('alert-dialog')` 的稳定类 `astryx-alert-dialog` 合并到 Dialog 根元素。

触摸运动与输入持有的浏览器验收见 [AlertDialog 一致性报告](../../../../../docs/parity/AlertDialog.md)。
