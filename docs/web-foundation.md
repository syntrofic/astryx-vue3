# Web 基础组件

工作台的「组件验收」提供独立示例。每个示例通过 `?component=W.<id>` 定位，完整 ID 和组件出口见 [实现清单](../catalog/implementation.json)。

## 默认视觉与动效

浅色模式使用白色页面底色。中性表面、灰绿选中状态、灰蓝列表和灰紫设置区用色块分组。轮廓保留给键盘焦点、错误和需要明确边界的控件。按钮和单行输入优先使用胶囊圆角，内容表面用横纵半径不同的弧线。按钮圆角可通过 `--sy-button-radius` 覆盖。圆角分级和流动间距的参考见 [Radix Themes](https://www.radix-ui.com/themes/docs/theme/radius) 和 [Open Props](https://github.com/argyleink/open-props)。

英文优先使用 Arial，再回退到包内的 Arimo。中文优先使用微软雅黑，再回退到包内的思源黑体 SC。加载按钮保留外框尺寸，文字让位与指示器出入场用非线性过渡。数值逐位更新，日期和时间的分隔符贴近相邻数字。窄屏下，内容列按空间自动换行。响应系统减少动态效果设置。

## 接入方式

| 用途 | 组件 | 接入方式 |
| --- | --- | --- |
| 操作 | SButton、SButtonGroup、SCloseButton | 按钮使用原生 `type` 和 `disabled`。按钮组提供 `size`、`variant` 和 `disabled` 的默认值。加载时焦点保留在按钮上，事件会被拦截直到加载结束。 |
| 文本字段 | SInput、STextArea、STextField、SInputGroup、SLabel、SDescription、SFieldError | 输入使用 `v-model`，原生 `name`、`autocomplete`、`pattern` 和 `form` 转发给控件。STextField 可接收标题、说明和错误的属性或插槽，并为内嵌输入控件建立关联。SInputGroup 的 `start` 与 `end` 插槽承载前缀和动作。STextArea 支持 `autoGrow`、`rows` 和 `maxRows`。 |
| 表单 | SForm、SFieldset、SErrorMessage | SForm 的 `submit` 事件提供原始事件与原生 FormData，`native` 启用浏览器提交。重置恢复控件挂载时的值。SFieldset 提供原生分组及整体禁用。用 `announce` 让 SErrorMessage 播报动态错误。 |
| 选择控件 | SCheckbox、SCheckboxGroup、SRadio、SRadioGroup、SSwitch、SSwitchGroup | 单个复选框和开关使用布尔 `v-model`。多选组使用字符串数组，单选组使用单个字符串。组内每个成员设置唯一的 `value`。有 `name` 的组通过原生表单提交。 |
| 浮层和导航 | SDialog、STooltip、STabs、SSelect | Dialog 和 Tooltip 支持 `v-model:open`。Tooltip 的 `trigger` 插槽接收一个可聚焦元素，提示内容通过 `text` 或默认插槽提供。Tabs 支持方向、手动激活和懒挂载，通过 `panel` 插槽接收当前面板条目。Select 的 `multiple` 使用数组，`clearable` 保留清除按钮的空间。 |
| 展示 | SCard、SSurface、SAvatar、SBadge、SChip、SSeparator | 卡片有 `header`、默认和 `footer` 插槽。Surface 的 `tone` 控制表面颜色。Avatar 用 `alt` 或 `name` 提供可访问名称并支持失败回退。Chip 的 `remove` 事件由调用方处理。纯装饰分隔线设置 `decorative`。 |
| 反馈 | SAlert、SSkeleton、SSpinner | Alert 可用 `announcement` 设置播报级别，操作通过 `actions` 插槽提供。Skeleton 保留内容占位，加载期间子内容不可操作。Spinner 支持 `size` 和 `label`，纯装饰用 `decorative`。 |
| 表格 | STable | 使用稳定的 `rowKey`，支持排序、分页、跨页勾选和 `cell` 插槽。用 `:virtual="{ height: 310, estimatedRowHeight: 39, minWidth: 415 }"` 挂载可见行及邻近行。行高变化会重新测量，正在使用的单元格保持挂载。 |

## 交互验收

组件示例同时用于 320 px 宽度的加载检查。自动化用例覆盖原生表单校验与重置、单选与多选提交、Tabs 手动激活、Tooltip 键盘关闭、加载时的按钮尺寸、跨字段焦点、批量归档和恢复，以及 2,000 行虚拟表格的编辑、焦点和选中状态。
