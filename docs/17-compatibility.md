# Astryx v0.7.23 替换与验证

[Syntrofic 的 GitHub Releases](https://github.com/syntrofic/astryx-vue3/releases) 从 v0.7.20 开始提供两份独立的 Web 归档。两份的对照版本均为 [Meta Astryx v0.7.23](https://github.com/meta/astryx/tree/3141e144832bf0e10a9ab9ffceb3b5e2dac395d1)，对应上游提交 `3141e144832bf0e10a9ab9ffceb3b5e2dac395d1`。外层发布版本号与上游各模块的版本号独立。

## 选择归档

- **保留已有 React 代码**。使用 `astryx-react-v0.7.20.tar.gz`。它包含从固定提交构建的 Core、Lab、Charts、Rich Text、Vega、七套主题、CLI 和构建插件，保留原有入口、类型声明、JSX、Hooks、CSS、组件引用及程序式 CLI。切换依赖来源时保留项目自己的 React、React DOM、StyleX 与所需的集成依赖。
- **在 Vue 3.5 中使用**。使用 `astryx-vue3-v0.7.20.tar.gz`。现有 Vue 应用可继续导入 `@syntrofic/*`。运行 `node vendor/astryx-vue3/link.mjs --astryx` 还可使用 `@astryxdesign/*`。Vue 模式下的组件按 Vue 语义运行，子内容、回调、ref 和组合函数分别使用插槽、事件、模板引用及 Vue 响应式约定。原样运行 React 源码请选择上方 React 归档。
- **纯静态示例**。Vue 归档自带运行时、主题、字体与 `browser.html`，可从本地 HTTP 服务加载。

按[接入指南](15-github-release.md)下载对应的归档和 SHA-256 清单。链接器在本地运行，不从注册表下载 Astryx。重装项目依赖后要重建链接。两份归档不可同时占用同一个 `@astryxdesign/*` 命名空间。范围涵盖 Web 运行模块、主题、CLI 和上游 Web 源码构建插件。React Native 不在该 Web 发行版内。

## Vue 静态接口审计

`pnpm audit:api` 对照五个模块，按模块、入口、符号计数。根入口与子路径可能重复导出同一符号。检查涵盖导出名与类型或值的种类、能解析为字面量集合或记录的类型，以及参数、返回值、组件属性与可调用签名。无缺失导出、未解析调用签名或映射后签名差异。

| 模块 | 入口 | 导出记录 | 同形签名 | Vue 适配签名 |
| --- | ---: | ---: | ---: | ---: |
| Core | 181 | 3,591 | 357 | 724 |
| Lab | 1 | 389 | 22 | 97 |
| Charts | 1 | 73 | 10 | 21 |
| Rich Text | 2 | 29 | 8 | 4 |
| Vega | 1 | 20 | 2 | 1 |
| 合计 | 186 | 4,102 | 399 | 847 |

491 条字面量记录和 351 条对象记录通过检查，其中 2 条对象记录应用了 Vue 映射。1,246 条签名中，847 条需要渲染器适配。例子包括 `ReactNode` 对应 Vue 子内容，DOM 事件处理器对应原生事件，React 的 `RefObject` 对应组件或元素引用。映射要求输入、结果和绑定来源符合相应规则。表格虚拟滚动的推断结果另检查 `tableProps` 的字段、数据提供函数和 `scrollToCell` 方法。脚本保留适配前的属性差异与适配后的判定。静态审计覆盖所列接口，无法代替业务运行验证。

## 发布门槛

[发布工作流](https://github.com/syntrofic/astryx-vue3/actions/workflows/github-release.yml) 在预检和标签构建中执行以下步骤。每次运行的 `astryx-api`、`browser-visual`、`browser-states`、`browser-interactions` 产物保留该提交的报告。跳过和不适用场景分别统计。

- 对照同一版的官方组件、CSS、七套主题、图标和消息目录，执行 SSR DOM、样式声明、静态截图与交互态截图比对。SSR 只归一化框架生成的结构、标识符和样式表示，保留调用方 ID 和引用关系。像素对照使用 Chromium 的 neutral 浅色主题。隐藏层、无法独立渲染的子部件及不可触发的状态不算通过。
- 样式检查覆盖 111 个组件目录，包括 `Heading` 从 Text 引入的共享样式，以及 `NavItem`、`Resizable` 和 `Swipe` 的独立样式表。动态变量、计算表达式和级联造成的静态值差异在报告中单列。Chromium 额外检查强制颜色下菜单与触发按钮的宽度变化、内侧描边和键盘焦点。
- 执行 TypeScript、Vue 与 CLI 测试，以及 Chromium、Firefox、WebKit 的桌面和模拟触屏交互。真机输入法、辅助技术和系统手势仍需[设备验收](https://github.com/syntrofic/astryx-vue3/blob/syntrofic-ui/docs/14-manual-device-checklist.md)。
- 从实际 Vue 归档新建消费项目，核对两个命名空间下的 264 个原生 ESM 导入、七套主题、字体、样式、SSR、类型、生产 Vite 构建、源码复制及断网 Chromium 点击。
- 从实际 React 归档新建消费项目，核对上游构建文件与依赖来源、215 个原生 ESM 导入、Babel、PostCSS、Next.js 和 Vite 集成、原版 CLI 命令与程序式入口、主题、SSR、Rich Text、Vega 及 TSX 正反例。
- 将两份归档放在同一个干净的临时项目中，用 Vite 编译 React JSX，并直接加载 Vue 版的静态页面。对照七套主题、浅色与深色下 14 组主按钮的尺寸、颜色、字体和截图 SHA-256，验证两端共 28 次断网点击。
- 所有检查通过后，发布任务再次核对版本标签、提交和两个 SHA-256 校验值，仅上传到 GitHub Releases。

## 复现

在已安装开发依赖的工作区运行以下命令。源码审计校验固定提交中的文件哈希。开发、对照与构建环境使用 pnpm，消费归档时无需安装 Astryx 的 npm 包。

```sh
pnpm setup:reference
git clone --depth 1 --branch v0.7.23 https://github.com/meta/astryx.git .tools/upstream-0.7.23
pnpm --silent run audit:api > astryx-api.json
pnpm check:themes
pnpm check
pnpm exec playwright install chromium firefox webkit
pnpm parity:visual --threshold=0 --channel=0
pnpm parity:visual:states --threshold=0 --channel=0
pnpm test:browser
```

## 旧项目

0.7.17 与 0.7.23 的接口不同。保留部分旧版入口和调用方式，例如 Lab 的 `TourStep` 组件以及迁入 Core 的 `CommentPin`、`SelectableCardGroup`、`TransferList` 家族。使用旧版的项目需要复核升级变化，尤其是筛选、表格插件、图标和主题。若要单独评估旧版，请在另一个目录检出 v0.7.17 并执行以下命令。这个报告与当前发布门槛分开。

```sh
node scripts/audit-api-parity.mjs --legacy --entries .tools/upstream-0.7.17 --literals --records --signatures --strict > legacy-api.json
```
