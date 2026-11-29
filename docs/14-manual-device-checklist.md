# 手动设备验证清单（Manual Device & Screen-Reader Validation Checklist）

> 自动化矩阵（`test-results/cross-engine/`）覆盖了 Chromium/Firefox/WebKit 桌面与移动仿真下的行为契约，
> 以及 Chromium 无障碍树与上游 React oracle 的递归比对（屏幕阅读器代理）。
> 以下内容**无法**在无人值守环境下自动化——没有 iOS 模拟器与 Android SDK，合成触摸/合成语音无法替代
> 真实设备的 OS 手势层、惯性滚动物理、虚拟键盘与真实屏幕阅读器输出。每次发布前按本清单抽查。

## 1. 让手机/平板访问 playground（LAN 暴露）

playground 的 Vite 配置默认端口 5199、监听 localhost。真机测试需要绑定到局域网：

```bash
export PATH="$PWD/.tools/node/bin:$PATH"

# 方式 A：直接透传 --host（vite 监听 0.0.0.0）
node node_modules/vite/bin/vite.js --host 0.0.0.0 --port 5199

# 方式 B：pnpm dev 透传参数
node $PNPM dev -- --host 0.0.0.0
```

然后在电脑上查局域网 IP（macOS：`ipconfig getifaddr en0`），手机连接**同一 Wi-Fi** 后访问：

```
http://<电脑局域网IP>:5199/
http://<电脑局域网IP>:5199/storybook/   # storybook 目录页
```

验收要点：

- 防火墙弹窗需允许 node 接受传入连接（macOS 首次会询问）。
- 手机与电脑必须在同一网段；企业 Wi-Fi 的 AP 隔离会导致不通，必要时改用手机热点反向共享。
- 媒体类 fixture（MediaPlayer）走公网样本视频，手机也需要外网。

## 2. iOS Safari + VoiceOver

前置：设置 → 辅助功能 → VoiceOver → 开启。用三指双击屏幕可快速开关（若已配置辅助功能快捷键）。

| # | 验证项 | 期望（对齐上游契约） |
|---|---|---|
| 2.1 | Button/Primary：VoiceOver 朗读 | 朗读「Primary Button, button」；双击激活且只激活一次 |
| 2.2 | Selector：单指双击触发器 | 朗读标签+当前值+「listbox 弹出」提示；选项以可调整值/按钮语义朗读；双击中选后弹层关闭、焦点回到触发器 |
| 2.3 | DropdownMenu：打开后逐项滑动浏览 | 菜单项顺序 = 视觉顺序；Escape 手势（双指 Z 形 scrub）关闭菜单 |
| 2.4 | BottomSheet：打开后 | 焦点进入 sheet 内；VoiceOver 朗读 sheet 标题；双指 scrub 关闭后焦点回到触发按钮 |
| 2.5 | TextInput ErrorStatus | 错误信息随输入框一起朗读（aria-describedby 关联），invalid 状态被播报 |
| 2.6 | Tabs/TabList | 朗读「tab」+ 选中态（selected）；左右滑动顺序正确 |
| 2.7 | Table 排序列头 | 排序按钮朗读升降序状态 |
| 2.8 | Tooltip 触发器 | 聚焦时长按/双击按住能读到 tooltip 内容（aria-describedby） |

## 3. macOS Safari + VoiceOver（桌面）

前置：Safari 设置 → 高级 → 「按下 Tab 键以高亮显示网页上的每一项」勾选（否则 Tab 不到按钮，这是
**Safari 平台默认行为**，自动化矩阵中 WebKit 的 Alt+Tab 适配即来源于此，不是组件缺陷）。

| # | 验证项 | 期望 |
|---|---|---|
| 3.1 | VO+方向键浏览 DropdownMenu 打开的菜单 | menu/menuitem 角色朗读正确，aria-expanded 状态变化被播报 |
| 3.2 | Dialog 打开 | VO 焦点被圈进对话框（dialog 标题朗读）；Esc 关闭后焦点还原 |
| 3.3 | MultiSelector 清除后 | 焦点回到触发器（**注意**：自动化已发现 Vue 实现此处理掉落到 body——见 test-results/cross-engine 报告；此条用于确认上游契约目标） |
| 3.4 | DateInput 日历弹出 | grid/表结构朗读，日期格子朗读完整日期 |

## 4. Android Chrome + TalkBack

| # | 验证项 | 期望 |
|---|---|---|
| 4.1 | Button/Selector/MultiSelector 朗读 | 角色与状态朗读与 iOS 一致 |
| 4.2 | BottomSheet 拖动关闭 | 单指按住 grab handle 快速下滑可以关闭 sheet（合成触摸在自动化中的近似结论需在此验证物理手势） |
| 4.3 | Lightbox 横滑翻页 | 单指左右横扫切换照片，页码计数同步 |
| 4.4 | 虚拟键盘弹出时 | TextInput/Typeahead 聚焦弹出键盘后页面布局不遮挡输入框；日历输入在移动端使用原生输入表面（自适应契约，非缺陷） |

## 5. 真实触控板（macOS）

合成事件无法再现惯性滚动与手势物理：

| # | 验证项 | 期望 |
|---|---|---|
| 5.1 | BottomSheet 慢速拖动手柄 | sheet 跟随手指/指针，松手后吸附到最近档位（不突兀跳变） |
| 5.2 | Lightbox 缩放后双指平移 | 图像跟随惯性平滑移动，边界有阻尼 |
| 5.3 | Carousel/ScrollableArea 惯性滚动 | 滚动链条不穿透到页面背景（overscroll  containment） |
| 5.4 | HoverCard 快速掠过 vs 停留 | 快速划过**不**打开（hover intent 300ms），停留才打开 |

## 6. 虚拟键盘与输入法（IME）

| # | 验证项 | 期望 |
|---|---|---|
| 6.1 | Typeahead 输入中文/日文 IME 组合串 | 组合期间（composition）不触发提交；Enter 确认 IME 候选时不误选中下拉项（上游有 IME_GUARD_DESIGN.md 契约） |
| 6.2 | PowerSearch token 编辑 | IME 输入 token 值时分词不错误切分 |
| 6.3 | iOS 虚拟键盘「完成」键 | 收起键盘后焦点不丢失到 body |

## 7. 结果登记

手动验证结果追加到 `test-results/cross-engine/manual-device-log.md`（日期、设备/OS 版本、浏览器、通过情况、
差异描述）。发现的组件级缺陷按 AGENTS.md 汇报格式登记，不在手动测试流程中修复。
