# ComplexSelector（Vue 3 移植）

> 官方来源：`@astryxdesign/core@0.7.17` → `.reference/node_modules/@astryxdesign/core/src/ComplexSelector/`
> （`ComplexSelector.tsx` 1092 行）。一致性报告：`docs/parity/ComplexSelector.md`。

## API 映射（ADR-5）

| 官方（React） | Vue |
| --- | --- |
| `value` + `onChange(value)` | `value` + `emit('change', value)` + `update:value`（`v-model:value`） |
| `children(value, onChange, close, state)` | 默认作用域插槽 `#default="{value, onChange, close, state}"`，或同名 `children` 函数 prop（迁移兼容） |
| `renderTrigger(triggerProps)` | `#trigger="triggerProps"` 作用域插槽，或同名函数 prop |
| `triggerLabel` | prop（也可用 `#trigger-label` 插槽） |
| `handleRef` | `defineExpose({open, close, toggle, isOpen})`（模板 `ref`） |
| `onOpenChange(isOpen)` | `emit('openChange', isOpen)`（也可传同名 prop） |
| `onClick / onKeyDown` | 原生事件 attrs（与官方一样落在 trigger 上） |
| `container* / control* / contentXstyle` | 同名 props |

## 行为要点

- trigger 点击切换 dialog popup；`ArrowDown` 打开；Escape / 外部点击关闭
  （复用 `../Layer` 的关闭栈/light dismiss/焦点陷阱）。关闭后，若原焦点仍在弹层内或已丢失，
  内置 trigger 接回焦点；自绘 trigger 始终接回焦点。回调随后执行，可以重新指定焦点。
- `isDisabled`：保留 tab stop、只写 `aria-disabled`、吞掉点击；内容里
  `onChange` 的 commit 也被拦截（官方用 insertion-effect ref 读最新可用性）。
- `renderTrigger` 模式：不渲染 Field / 控件盒，调用方控件成为锚点、焦点返回目标
  与 combobox 语义载体；`triggerProps` 含 `ref/id/onClick/onKeyDown/role/aria-*`。
- popup 是 `role="dialog"`（`aria-haspopup="dialog"` + `aria-controls=contentId`），
  内容容器 `styles.content`（480px block cap + 视口/Layer inset 夹取 + padding 3）。

- `changeAction` 等待期间，内容和作用域插槽收到最近提交的乐观值，控件显示 busy 反馈。
  所有动作结算后恢复读取受控值。外部 `isLoading` 也计入 busy。
- `disabledMessage` 和 tooltip 状态分别由触发器与独立的状态按钮显示；字段标记和说明通过 ARIA 关联。

## 已登记偏差

浮层复用 Vue Layer 的定位和入场。完整 Popover 宿主生命周期与浏览器焦点归还仍待运行对照。
