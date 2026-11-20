# Web Pro 反馈组件

| 编号 | 入口 | 验收场景 |
| --- | --- | --- |
| 131 | `SNumberValue` | 八组数值示例覆盖货币、百分比、紧凑记法、符号、单位、前后缀、关闭动效和大整数。切换 999 与 1,001 检查宽度。 |
| 132 | `STrendChip` | 六组示例覆盖升降、持平、下降为好、三种尺寸、样式和单位。切换方向时箭头旋转，读数按位更新。 |
| 133 | `SPressableFeedback` | 检查高亮、触点扩散、按压位移、按住确认、点按进度和禁用。测试鼠标和键盘按压及系统减少动效。 |

`SNumberValue` 使用 `Intl.NumberFormat` 和现有字符动效，支持 `number` 与 `bigint`。用 `formatOptions` 传递币种、工程记法、格式和小数精度等配置。默认插槽可读取 `formatToParts` 结果，前后缀可使用属性或插槽。`reserve` 按字符宽度预留读数区，适合数值会跨数量级的页面。[HeroUI Pro Number Value](https://heroui.pro/docs/react/components/number-value)

`STrendChip` 根据正负值自动选取方向，也可用 `trend` 覆盖。用 `positive="down"` 把下降标为有利，读屏通过 `directionLabels` 取得方向文本。箭头与数字共用同一行。[HeroUI Pro Trend Chip](https://heroui.pro/docs/react/components/trend-chip)

`SPressableFeedback` 默认生成按钮。需要把反馈应用到现有按钮或链接时，使用 `as-child`。反馈状态覆盖指针、键盘、取消和移出，通过 `pressed-change` 通知使用者。按住确认和点按进度支持四向扫过、时长、复位与完成回调，提前松开确认键会取消操作。系统减少动态效果时保留状态反馈和操作时长。[HeroUI Pro Pressable Feedback](https://heroui.pro/docs/react/components/pressable-feedback)

评审图片按编号放在单独的思源子文档。[组件截图与验收](https://kb.syntrofic.com/?id=20261120170405-zcmv5nc)
