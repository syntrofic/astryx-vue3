# Web 浮层与反馈

工作台编号为 069–079。截图包含抽屉边位、面板吸附和嵌套、轻提示队列、横纵滑块以及不确定进度。[组件截图与验收](https://kb.syntrofic.com/?id=20261120170405-zcmv5nc)

| 编号 | 入口 | 接入方式 |
| --- | --- | --- |
| 069 | `SDrawer` | `side` 支持四个屏幕边缘。使用 `#trigger` 或 `v-model:open` 打开。用手柄拖动关闭，正文单独滚动，可配置遮罩、Escape 与关闭按钮。 |
| 070 | `SSheet` | 包含抽屉的控制方式，增加 `detached`、吸附档位、可选顺序换档和 `v-model:snap-point`。支持在父面板中打开子面板。 |
| 071 | `SToast` 与 `SToastProvider` | 管理多条通知和逾时、撤销操作、关闭、指针滑动、键盘访问、六种位置以及 Promise 状态。 |
| 072 | `SSlider` | 数字绑定单滑块，数组绑定范围。支持横纵方向、RTL、步进、刻度和独立标记。提交最终值时触发 `commit`。 |
| 073 | `SMeter` | 表示存储或容量读数，公开 `meter` 语义。使用 `min`、`max` 和 `formatOptions` 定义范围与读数格式。 |
| 074 | `SProgressBar` | 带进度条语义的线性进度。未传有效数值或开启 `indeterminate` 时显示不确定态。 |
| 075 | `SProgressCircle` | 环形进度，支持尺寸、环宽、色调、内部数值和不确定态。 |
| 076 | `SAvatarGroup` | 支持重叠和网格排布，用 `max` 限制可见数量，`total` 表示已知总数，溢出提示提供可访问文字。可用插槽定制头像与计数。 |
| 077 | `SKbd` | 单个键或组合键使用原生 `kbd` 语义。可用命名键、文字或自定的可访问标签。 |
| 078 | `STypography` | 支持六级标题、正文、导语、小字、代码和富文本。通过 `as` 选择语义元素，通过 `variant` 选择排版规格。 |
| 079 | `SScrollShadow` | 在纵向、横向或双向可滚动区域标示还有内容的边缘。可设置提示厚度、滚动偏移和需要显示的边缘，内容或视口变化时重新计算。 |

滑出面板以所在方向的可用视口为尺寸基准。吸附档位支持比例、像素数，以及带有 `%`、`px` 或 `rem` 的长度字符串。`snapPoint` 为 `null` 时展开至当前大小档位允许的最大范围。用手柄点按可循环换档，方向键可切换相邻档位，Home 与 End 到达首尾。嵌套面板关闭后焦点回到父面板的触发按钮。

轻提示队列可以用 `createToastQueue()` 创建，传给 `SToastProvider` 的 `queue`。组件树内也可以用 `useToastQueue()` 取得最近的队列。用 `add`、`update`、`close` 或 `promise` 操作。悬停、通知区内聚焦、窗口失焦期间暂停自动关闭。超出可见上限的提示在重新显示时开始计时。可通过 F8 或自行设置的快捷键将焦点移到通知区。

```vue
<script setup lang="ts">
import { SButton, SToastProvider, createToastQueue } from '@syntrofic/ui'
import '@syntrofic/ui/style.css'

const queue = createToastQueue()
</script>

<template>
  <SToastProvider :queue="queue" placement="bottom-end" dismiss-label="关闭提示">
    <SButton @click="queue.add({ title: '已保存', status: 'success' })">保存</SButton>
  </SToastProvider>
</template>
```

滑块在拖拽时直接跟随指针，键盘调整时用非线性过渡。度量和进度的数值逐位更新，确定值与不确定态共用布局。减少动态效果模式保留数值、轨道、键盘焦点和操作反馈。
