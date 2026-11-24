## 默认主题

Syntrofic UI 采用 Astryx 0.7.17 的 Neutral 主题。用 `--sy-canvas` 设置页面底色，用 `--sy-surface` 设置普通表面，用 `--sy-accent` 和 `--sy-accent-on` 配对绘制主要操作。Neutral 浅色画布为 `#f1f1f1`，表面为 `#ffffff`，主要操作为 `#1b1b1b`。深色画布为 `#1b1b1b`，普通表面为 `#262626`。

依照颜色的用途选择令牌。正文和辅助文字使用 `--sy-text` 与 `--sy-text-muted`。状态同时使用符合语义的颜色和文字或图标。主题可显式设为浅色、深色，或设置 `data-sy-theme="system"` 跟随设备。

## 排版与尺寸

使用 Astryx 的字体与类型尺度。Neutral 使用 Figtree，正文基准为 14 px，窄屏触摸设备采用 16 px 基准。标题用 `SHeading`，正文和辅助文字用 `SText`。按钮和字段共享 28、32、36 px 控件尺度。NativeScript 的触控布局采用逻辑像素。

| 用途 | Neutral 默认值 | Syntrofic 令牌 |
| --- | --- | --- |
| 基础间距 | 4 px | `--sy-space-1` |
| 常规内容内边距 | 12 px | `--sy-inset` |
| 按钮与字段圆角 | 10 px | `--sy-radius-sm` |
| 容器、代码块与弹窗圆角 | 12 px | `--sy-radius-md` |
| 页面圆角 | 28 px | `--sy-radius-lg` |

## 交互与动效

Neutral 的快速与中等动效分别为 125 ms 和 300 ms，标准曲线为 `cubic-bezier(.24, 1, .4, 1)`。把短动效用在悬停和按压，把中等动效用在浮层与局部布局变化。尊重减少动效偏好，保持可辨识的键盘焦点和操作反馈。浮层使用统一的焦点管理与滚动锁。

## 在项目中使用

引入 `@syntrofic/ui/style.css`。可以用 `syntrofic component <name> --props` 查组件，或用 `syntrofic template list` 找布局。需要品牌主题时，从 Neutral、Stone、Matcha、Chocolate、Butter、Gothic 和 Y2K 中选择。Gothic 提供深色外观。

[完整设计系统来源与许可](/acknowledgements/) · [组件移植索引](/docs/standard-design/)
