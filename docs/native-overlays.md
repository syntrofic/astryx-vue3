# Native 对话框与通知

编号 122 和 123 对应原生应用的验收页面。[Native 安装与预览](native-foundation.md) · [思源组件截图与验收](https://kb.syntrofic.com/?id=20261120170405-zcmv5nc)

| 编号 | 组件 | 验收场景 |
| --- | --- | --- |
| 122 | `SNativeDialog` | 用紧凑的归档确认演示两个打开入口、取消、确认过程中的加载态和按入口恢复焦点。用名称编辑演示关闭按钮、初始输入焦点和键盘下的布局。 |
| 123 | `SNativeToastProvider`、`SNativeToast` | 连续发送四条通知，最多同时显示两条，退出后补位。核对顶部提醒、持久通知、撤销操作和一键清除。可从对话框内触发通知。 |

## 对话框

`v-model:open` 管理打开状态。`triggerLabel` 提供默认入口，自定义入口可以使用 `#trigger`，也可以调用组件的 `show(returnFocus)`。内容和底部操作插槽接收 `close(reason)`，`closed` 在原生窗口关闭后返回原因。

对话框用原生模态窗口阻断背景交互。正文支持滚动，标题和底部操作保留在各自的布局行。入场时面板轻微收拢并显现，关闭时先过渡再释放原生窗口。打开后可用 `initialFocus` 选定初始焦点，关闭后恢复触发入口。点按外部、Android 返回键和从标题区向下拖动均可独立配置。

```vue
<SNativeDialog triggerLabel="归档项目" title="归档项目？" description="归档后可恢复。">
  <template #footer="{ close }">
    <SNativeButton label="取消" variant="secondary" size="sm" @tap="close('cancel')" />
    <SNativeButton label="确认归档" variant="danger" size="sm" @tap="close('confirm')" />
  </template>
</SNativeDialog>
```

## 通知

用 `SNativeToastProvider` 包裹页面区域，从默认插槽或子组件的 `useNativeToast()` 取得管理器。传入字符串显示简短通知，也可传配置指定标题、说明、级别、位置、操作和持续时间。`render` 可渲染自定义内容，重复使用同一 `id` 会返回已有通知的编号。

通知按提交顺序排队。计时从入场结束后开始，处理动作、内容受触摸、读屏焦点停留及应用进入后台时暂停。处于退场的通知仍占用名额，退场结束再显示队首。设置 `duration: 'persistent'` 可以让通知等待手动关闭。库内对话框开启时，通知区域切换到当前模态窗口。

```ts
const { toast } = useNativeToast()
toast.show({
  label: '项目已归档',
  duration: 'persistent',
  actionLabel: '撤销',
  onAction({ dismiss }) {
    restoreProject()
    dismiss()
  },
})
```

`pnpm check:native` 覆盖队列容量、重复编号、后台与触摸同时暂停、剩余时间恢复、退场后补位和清除队列，并在独立安装后构建 iOS 和 Android 示例脚本。设备验收仍需核对键盘、系统返回、拖动、读屏、原生窗口背景以及从对话框触发通知，再补截图。对话框目前提供实色遮罩，iOS 模糊遮罩列入玻璃效果能力的验收。[HeroUI Native Dialog](https://heroui.com/en/docs/native/components/dialog) · [HeroUI Native Toast](https://heroui.com/en/docs/native/components/toast)
