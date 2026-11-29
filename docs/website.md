# Astryx 官网复刻（apps/playground）

> 目标：用本仓库的 Vue 3 设计系统「尽可能完整地复刻」官方 <https://astryx.atmeta.com>，
> 并在本地提供可交互预览。
> 状态：**已落地**（首页 1:1 几何对齐 + 6 个子页面；构建、深色模式、移动端均已验证）。
> 预览：`pnpm dev` → <http://localhost:5199/#/>

---

## 1. 事实来源

| 来源 | 用途 |
| --- | --- |
| 官方站点 <https://astryx.atmeta.com>（`/`、`/components`、`/templates`、`/themes`、`/docs/getting-started`） | 页面结构、文案、几何尺寸、品牌主题令牌、图片资产 |
| 无头浏览器（Playwright + Chromium）抓取 | 渲染后的 DOM 结构、计算样式、`getBoundingClientRect()` 几何、全页截图 |
| `@astryxdesign/cli@0.7.17` 的 `assets/templates/pages/*/template.doc.mjs` | 58 个官方页面模板的 id / 名称 / 分类 / 描述 |
| `docs/specs/components/*.json`（由官方 `*.doc.mjs` 抽取） | 174 个公开组件的名称 / 分类 / 描述 |
| `@astryxdesign/cli@0.7.17` 的 `assets/docs/` 及 CLI 自带的 `.doc.mjs` 参考文件 | 英文指南、主题索引、CLI 命令、API 函数、schema 与枚举，包含代码块、表格和列表 |
| `@astryxdesign/core` 站点内联 SVG | Astryx 字标 / 角标 / 装饰图形 / Meta Open Source 字标（见 `site/brandMarks.ts`） |

官方站点本身就是 Astryx 构建的（`<html data-astryx-theme="astryx">`），因此复刻方式是
**用我们已移植的组件重画同一套 DOM 结构与几何**，而不是截图平铺。

---

## 2. 运行方式

环境（与仓库其它验收一致）：

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
```

开发预览（端口 5199）：

```bash
cd /Users/fengyuchen/Desktop/syntrofic-ui
node $PNPM dev        # 等价于 pnpm --filter @syntrofic/playground dev
# 打开 http://localhost:5199/
```

生产构建：

```bash
cd apps/playground && ../../node_modules/.bin/vite build
```

站点路由（hash，无需 vue-router）：

| 路由 | 页面 |
| --- | --- |
| `#/` | 首页（五屏主题轮播，素材差异见 §7） |
| `#/components` | Components 组件库（174 组件 / 11 分类 + live preview） |
| `#/templates` | Templates（58 个官方模板，均可筛选并打开） |
| `#/themes` | Themes（7 套官方主题实时换肤 + Studio 预览） |
| `#/docs/<slug>` | Docs（316 个本地指南、主题索引、CLI 参考及上游包参考入口，支持复制节级链接） |
| `/llms.txt` | Astryx CLI 面向代理的上游指南，注明 React 与本地 Vue 的版本背景 |
| `#/changelog`、`#/changelog/<package>[/<page>]` | 上游发布记录（Core、CLI 和 Rich Text，支持版本直达） |
| `#/blog`、`#/blog/<slug>` | Astryx 博客（16 篇发布文章，按类型筛选，正文可搜索） |
| `/rss.xml`、`/blog/<slug>.txt` | 博客 RSS 及每篇发布文章的纯文本 Markdown |
| `#/playground` | Playground（58 个已接入的官方页面模板） |
| `#/storybook`、`#/storybook/<component>[/<story>]`、`#/storybook/<component>/docs` | Vue 组件故事、参数与事件、主题画布和组件文档 |
| `#/storybook/<component>/<story>/canvas` | 全页故事画布，使用浏览器原生视口和页面滚动 |
| `#/sandbox`、`#/sandbox/templates`、`#/sandbox/pages/<slug>` | Sandbox 场景目录、本地模板及已移植交互场景 |
| `#/community` | Community（贡献方式、贡献者头像墙、设计资源和社交渠道） |

---

## 3. 目录与实现

```
apps/playground/src/website/
  WebsiteApp.vue          # 根：Theme(astryx) + ToastViewport + hash 路由 + Header/Footer
  theme.ts                # 官方 astryx 品牌主题快照（defineTheme，44 个令牌差异项）
  router.ts               # 极简 hash 路由（不新增依赖）
  website.css             # 站点级几何/布局（令牌驱动，含响应式与深色适配）
  ComponentPreview.vue    # Components 页的手写缩略预览
  FixturePreview.vue      # 进入视口后加载组件并渲染预览
  ThemePreview.vue        # Themes 页「Studio」实时主题预览
  data/
    components.ts         # 生成：174 组件 / 11 分类（源：docs/specs/components）
    templates.ts          # 生成：58 官方模板（源：CLI template.doc.mjs）
    docs.ts               # 原有 Getting Started 快照
    docCatalog.ts         # 导航、指南链接与段落标识
    guides.generated.json # 英文指南、主题索引与 CLI 参考快照
    packageDocs.generated.json # 上游 Core、CLI、Rich Text 包参考
    changelog/            # 上游发布记录，每五个版本一个按需加载的数据文件
    changelog.generated.json # 发布记录分页与搜索索引
    search.ts             # 本地全文索引与结果排序
    preview-recipes.mjs   # 补充交互状态、父级上下文与组合示例
    previews.generated.ts # 选定的组件 fixtures 和按需加载器
    themes.ts             # 7 套官方主题 CSS 引入 + 元信息
  site/
    SiteHeader.vue        # 顶栏和搜索快捷键
    SiteSearch.vue        # CommandPalette 搜索面板
    SiteFooter.vue        # 字标 + Meta Open Source + 导航 + 社交 + 法务
    brandMarks.ts         # 官方品牌 SVG 快照
    icons.ts              # 顶栏/页脚图标（lucide 与品牌 mark）
  pages/
    HomePage.vue          # Hero / Start anywhere / powers / blog / Discover CTA
    ComponentsPage.vue    # Browse the library（sticky 索引 + 分类卡片网格）
    TemplatesPage.vue     # 筛选 chips + 3 列模板卡
    ThemesPage.vue        # 主题列表 + 嵌套 Theme 实时预览
    DocsPage.vue          # 两栏 docs（Markdown 正文 + 代码块）
    PlaygroundPage.vue    # 选择与运行已移植的模板
    CommunityPage.vue     # 社区入口
```

生成数据（可复跑，源都在 `.reference/` 内）：

```bash
node scripts/gen-website-data.mjs
node apps/playground/src/website/data/snapshot-docs.mjs
node apps/playground/src/website/data/generate-previews.mjs
```

上游包参考从 Astryx 0.7.17 的 README 和包元数据选取。运行
`node apps/playground/src/website/data/snapshot-package-docs.mjs` 可从固定提交
更新快照，常规站点构建直接读取仓库内的 JSON。摘录保留上游来源，许可证收录在
`LICENSES/Astryx-MIT.txt`。站点将 React 和 StyleX 示例标为上游资料。
[官方 Docs 路由](https://github.com/meta/astryx/blob/0b48882df9c0bf8e49c8f7306737b6972c8dcd15/apps/docsite/src/app/%28docs%29/docs/%5Btopic%5D/page.tsx)

发布记录使用同一个固定提交下的上游 `CHANGELOG.md`，可运行
`node apps/playground/src/website/data/snapshot-changelog.mjs` 重新生成。文档保留版本内的原有分组和贡献者。
顶栏搜索按包名、版本号及分类定位版本，正文在打开该页时加载。
[官方发布记录分页实现](https://github.com/meta/astryx/blob/0b48882df9c0bf8e49c8f7306737b6972c8dcd15/apps/docsite/src/lib/changelogPages.ts)

博客快照从同一提交读取已发布的 Markdown、作者元数据以及仓库内图片。运行
`node apps/playground/src/website/data/snapshot-blog.mjs` 可更新本地快照。
文章保留原署名、日期和相关链接，随附图片的许可证位于 `public/website/blog/LICENSE.txt`。
[官方博客源码](https://github.com/meta/astryx/tree/0b48882df9c0bf8e49c8f7306737b6972c8dcd15/apps/docsite/src/content/blog)

Vite 从同一博客快照提供开发端点并输出静态 RSS 和纯文本文件。发布时可通过
`PLAYGROUND_BLOG_URL` 或绝对 Vite `base` 指定公开部署地址。没有已知部署地址时，
静态 RSS 使用 Astryx 官方文章和纯文本 URL。Playground 文章标题旁的复制按钮
保留当前部署地址和 hash 路由，定位到文章内对应标题。
[官方 RSS 路由](https://github.com/meta/astryx/blob/0b48882df9c0bf8e49c8f7306737b6972c8dcd15/apps/docsite/src/app/rss.xml/route.ts)

同一个静态发布入口提供上游 `/llms.txt`。可从 Docs 侧栏打开，稳定版上游通过
CLI 提供机器可读的逐篇指南。Docs 章节和子标题可复制当前站点的 hash 链接，
原有链接继续有效，同时接受官方标题片段。
[官方 llms.txt 路由](https://github.com/meta/astryx/blob/0b48882df9c0bf8e49c8f7306737b6972c8dcd15/apps/docsite/src/app/llms.txt/route.ts)

Vue Storybook 提供 174 个组件总览和本地文档页，其中 164 个组件可打开随库的 fixtures。
文档页按需读取 0.7.17 的组件规范，显示用法、部件、官方 props、无障碍要求、主题目标和示例。Hooks 和相关组件的 Docs 子页显示 Vue 组合函数的调用签名和重载，以及现有固定版钩子文档中的参数和返回项。
已接入 3,029 个官方故事，覆盖 AppShell、AspectRatio、BaseTypeahead、Blockquote、Button、ButtonGroup、Avatar、AvatarGroup、AvatarGroupOverflow、AvatarStatusDot、Badge、Banner、Card、Carousel、Center、Chart、ChatComposer、ChatLayout、ChatAdditions、ChatReasoning、ChatVirtualizer、CircularProgress、CircleCheckIndicator、ClickableCard、CodeBlock、CodeEditor、Collapsible、CollapsibleGroup、CommandPalette、CommentPin、Comments、ContainerCorners、DiffViewer、Divider、EmojiPicker、EmptyState、Field、FieldLabel、FieldStatus、Grid、GridSpan、Heading、HStack、Icon、IconButton、InfoTip、Item、Kbd、Layer、Layer Dismissal、Layout、Lightbox、LineClamp、List、ListInput、LogStream、Markdown、MediaPlayer、MetadataList、MobileNav、NavIcon、NavigationStack、Outline、OverflowList、Overlay、PageControl、PowerSearch、ProgressBar、PullToRefresh、RadialChart、Resizable、SankeyChart、Schedule、ScrollableArea、Section、SelectableCard、SelectableCardGroup、SideNav、Skeleton、Spinner、Stack、Stat、StatusDot、Stepper、SVGIcon、TabBar、TabBarMoreList、Table、Text、ThreeD、Thumbnail、Toast、Token、Tokenizer、Toolbar、TopNav、TopNavMenu、Tour、TransferList、TransferListSelector、TreeList、Typeahead、TextInput、TextArea、FileInput、NumberInput、Switch、
CheckboxInput、CheckboxList、RadioList、SegmentedControl、ToggleButton、Slider、FormLayout、InputGroup、Breadcrumbs、BreadcrumbItem、
Link、Pagination、TabList、Calendar、DateInput、DateRangeInput、DateTimeInput、TimeInput、
Timer、Timestamp、AlertDialog、Dialog、Drawer、DrawerHeader、Popover、HoverCard、Tooltip、BottomSheet、BottomSheetSwitcher、
DropdownMenu、ContextMenu、MoreMenu、Selector、MultiSelector、ComplexSelector 及对应的子组件、无障碍、导航和历法故事。其中 TextInput 的八个移动键盘故事
使用全页画布，固定高度 BottomSheet 故事使用普通画布。全页链接携带选定的主题、明暗和方向。
Breadcrumb 菜单、日期清除、受限预设和 Timer 跳动等 `play` 可以重放。Calendar 的四个
hydration 故事通过 Vue SSR 生成 HTML，再对同一节点 hydrate。跨午夜时钟由外部驱动。
Popover、HoverCard 和 Dialog 的第二文档示例使用同源 iframe 及浏览器原生 Document
Picture-in-Picture。Popover 的全页 recipe 随链接传递指定的呈现参数。Tooltip 的六个编辑器
装饰示例分别接入 Lexical 原生编辑器和 RichTextEditor，两条回放检查选区变化或卸载后提示消失。Dialog Hero Header 的十个故事使用公开 Lab 组件，几何和自定义标题焦点的回放均已接入，待浏览器验收。
TabList 的 `FullBleedGeometry` 包含七个渲染场景，回放接入固定版的几何和边界断言。Link 导航故事在画布中记录外跳和下载动作。
BottomSheet 系列包含 56 个故事，覆盖无障碍滚动、软键盘、吸附点、退出焦点、替换、堆叠和 Switcher。
指定 `mobile1` 和 `mobile2` 的本地故事分别使用 320 × 568 和 414 × 896 的 iframe。四个 RichTextEditor Markdown Parity 故事另提供原版的 390 × 844 和 1440 × 900 视口。真实触摸和系统键盘待验收。 [Storybook 视口预设](https://storybook.js.org/docs/essentials/viewport)
菜单系列保留数据与组合子项、强制和自适应呈现、打开子菜单的回放以及跨文档示例。Shadow DOM 示例挂载独立 Vue 根。
选取组件保留搜索、空态、复选、行操作、右到左和嵌套焦点场景。部分几何与原生顶层断言仍待迁移。
表单故事保留真实选择文件和拖放、数值步进、文本验证、开关拖动、FormLayout 响应式布局，
以及 InputGroup 中 Tokenizer 的单行溢出和两端控制回放。回放和浏览器原生交互待验收。
复选和单选故事包含半选、多选、异步提交、自定义指示器、禁用原因和 Dialog 中的 Tab 顺序。
Slider 故事包含双滑块重合、最小间距、滚动容器和触摸提交记录。无障碍故事已接 Vue 组件，自动检查待接。
Avatar 系列保留远程头像、失败回退、状态点、溢出交互、键盘导航和 HoverCard。头像加载依赖上游示例的外部服务。
ProgressBar 已接全部主故事和七个 Core 无障碍状态，另外五个环形进度无障碍示例使用 Lab CircularProgress。Skeleton 圆角控制同时保留数字和文本选项，并在全屏深链接中保留类型。
Toast 系列包含无 Provider 回退、Viewport 嵌套、重复消息合并、模态关闭后的播报和撤销。状态消息无障碍场景也接入了 Lab ChatTypingIndicator。Banner 和 EmptyState 按实际插槽内容判断是否显示可选区域。
Carousel 保留原始场景图、缩略图删除及复位、独立控制与分页。Collapsible、CollapsibleGroup 和 TreeList 保留展开状态、主题覆盖和焦点场景。Lightbox 复用上游示例图，覆盖受控分页、缩放、说明布局、视频和同源 iframe。富说明由 Vue 节点渲染，说明编辑控件待补。
Table 主故事、无障碍状态及十四组插件故事已接入，覆盖列宽与可见性、排序、筛选、树形与分组、行展开、跨页选取和窗口化。跨页选择的交互可重放，上游断言和部分模拟键盘步骤待接。
List 和 Item 的故事保留真实重排、滑动动作、独立子控件、紧凑触控区域和首行对齐回放。Lab 的 TransferList 系列演示分组和禁用、即时及暂存提交、表格列配置。ListInput 演示可编辑行、固定操作列及窄屏布局。Divider、Kbd、NavIcon、HStack、Section 和文本重排示例已接入。文本重排的独立无障碍用例待接。
Text 和 Heading 主故事保留 500 行截断示例、字形和标题语义矩阵。Stepper 保留轨道、受控操作和窄宽折叠。MobileNav、TopNav、TopNavMenu 和 SideNav 系列覆盖响应式切换、悬停交接、缩放及键盘焦点。SideNav 内联 ref 的注册时序用 Vue 提交替代 React 提交。
AppShell、Layout、Grid 和 Toolbar 保留官方布局矩阵、浮层、滚动、筛选及溢出场景。CommandPalette 保留异步检索、状态和子组件。TextInput 与 TextArea 的 29 个无障碍绑定状态使用真实受控字段。ScrollableArea 保留三条焦点、粘滞和 RTL 滚动回放。
聊天、Markdown、CodeBlock、DiffViewer 和 Field 系列已登记到 Vue 画布。Markdown 的部分插件和焦点回放用 Vue 适配。ChatAdditions 使用公开 ChatEmojiPicker，独立的 EmojiPicker 从固定版数据按需加载九组表情。CodeEditor 演示语法、占位符和只读，ChatReasoning 和 LogStream 演示流式内容及焦点或滚动交互。Lab 区从 `@syntrofic/lab` 加载独立工作区组件。
Lab Docs 主路由及子路由按需读取同一提交的 47 份英文 API 资料。Storybook 的 Vue 类型表从五个工作区包根入口的公开 Vue 组件生成，包含单文件组件和 TypeScript 声明。Core 导入示例使用与固定版对应的实际公开子路径。运行 `node scripts/snapshot-vue-story-api.mjs` 更新。TabBar 和 NavigationStack 的全页故事保留触摸交互，ChatVirtualizer 使用文档滚动展示 10,000 条消息。
Storybook 的 `#/storybook/HookReference/docs` 可按包查找公开组合函数并直接打开其调用签名，固定版提供参数及返回值说明的条目会一并显示。独立 Charts 和 Lab 的同名函数各有自己的链接。
固定版的 `storybook/?path=/story/<id>`、`storybook/?path=/docs/<id>` 和 `iframe.html?id=<id>&viewMode=story` 可打开本地 Vue 故事、文档或独立画布。iframe 使用 `viewMode=docs` 时会显示独立文档。标准 `globals` 支持主题、明暗和方向，`args` 按各 Vue 故事的参数形状读取标量、数组、嵌套属性、颜色和日期。
`index.json` 和 `storybook/index.json` 提供 Storybook v5 索引。独立故事画布在内容装载后提供 `#storybook-root` 和 RTL 审计元数据，直接使用请求方设置的视口。
Args 显示固定版的参数说明和条件控件，静态默认值支持对象和数组。Docs 使用故事声明的 iframe 高度，并尊重示例隐藏设置。四条 Rich Text Markdown Parity 故事使用固定版声明的手机与桌面视口。
构建 Playground 后，`pnpm rtl:audit --output test-results/rtl-audit-report.json` 从不可变静态构建中的独立故事画布比较 LTR 与 RTL。五个组件包共享固定版自动发现、139 条精确目标和适用性登记。D1 先只读取候选故事的静态审计元数据，再重放选定代表故事；D1/D5/D6 工作项之间更换浏览器目标，避免浮层状态串扰。可用 `--packages` 或 `--filter` 缩小范围，或用 `--shard` 与 `--merge-shards` 并行扫描。带 `ci:run-rtl` 标签的 PR 按源码变更及其依赖确定组件，手动工作流生成全量报告。报告记录静态产物身份，并校验分片和每项预定扫描是否完成。Vue 目标选择器及浏览器结果待验收。
Tour 的故事保留锚点、位置与对齐控制。SVGIcon 的三组故事覆盖普通图标、权重稿、精灵图及默认注册表。Tokenizer 和 PowerSearch 的主套件包含溢出、移动呈现、RTL、异步数据与原版几何回放的 Vue 适配。
Comments 的故事覆盖完整面板、嵌入及独立编辑，Schedule 覆盖受控日期与视图、时区和异步数据。Radial 和 Sankey 使用原始图表数据与主题色。Typeahead 的五个回放覆盖异步追加期间的键盘与鼠标协调，浏览器表现待验收。
Chart 的六个数据故事加载原版 Vega CDN 数据。ChartAdvanced 专门演示置信带、误差线、OHLC 和图例。ThreeD 保留投影、旋转、背景分区及 SVG/WebGL 对照。MediaPlayer 保留 14 个音视频故事及原生媒体状态。Layer 的 20 条几何回放及 Layer Dismissal 浮层示例使用 Core，Resizable 保留受控面板、RTL、键盘、拖动及 iframe 场景。
Chart 新增坐标范围交互、联动过滤、GPU 选点、流式数据和实时帧间隔故事。BaseTypeahead 的五条回放和 Window Splitter 的 12 个状态已登记，实际键盘操作和几何待验收。
Lab Chart 的 Docs 提供 ChartBrush、ChartZoom、ChartSelect 和 ChartReferenceLine 的 Vue 参数与公开导入路径。坐标交互和联动故事使用相同入口。
独立 Charts 区使用 `@syntrofic/charts` 的配置模型接入全部 51 个故事，覆盖图表控件、主题配色、SVG 图层和 WebGL 数据流。Chat、ChatComposerInput、ChatDictation、ChatTokenizedText 和 ChatToolCalls 的 58 个故事覆盖原始对话数据、文件、语音和工具事件。
Rich Text 区使用真实 Lexical 编辑器展示 Markdown、工具栏和扩展节点，并提供编辑器、工具栏、自动链接插件和查看器的固定版 Docs。Vega 区提供固定版 API 文档，通过真实引擎渲染雷达图，并通过 Lab 的主题故事演示配置变化后的 View 重建。
四个 Recharts 主题故事使用固定版的 Recharts 3.10.1。Vue 负责应用主题及图表外的内容，图表区域按需加载 Recharts 所需的 React 运行时。
上游目录中的 3,029 个固定版故事均已接入本地画布。画布支持 Probe、None 和系统配色。内嵌 None 从同一份 Core CSS 取得基础令牌。Vega 色阶示例保留原始规范，Rich Text Playground 使用真实 Lexical 图片节点。可运行
`node apps/playground/src/website/pages/storybook/snapshot-official-stories.mjs` 更新。
[官方 Storybook 源码](https://github.com/meta/astryx/tree/0b48882df9c0bf8e49c8f7306737b6972c8dcd15/apps/storybook)

Sandbox 复用官方 0.7.17 的 42 个项目的标题、分类和搜索文案。常规路由使用独立 AppShell 和 SideNav，主题及明暗设置在预览外框和内容页共用。目录卡片复用上游文字截断和悬停效果。42 个目录入口均在本地，包括 Component Overview、Text Types、Mobile Type、Mobile Spacing、Mobile Prototypes、Scroll Edge Taps、Layout DSL、Motion Lab Overview、CodeBlock Perf、Markdown Perf、Animated Layout Perf、DiffViewer Perf、
TextArea Counter、Minute Wheel Loop、BottomSheet Pull、Menu Press Cases、
AlertDialog Cases、Swipe Actions Cases、Navigation Alignment、TopNav Menu、Mega Menu、
Link Patterns、Table Overview、Table Lab、Perf Scenes、Chat Layout、Dictation Lab、Tap Targets、Motion Examples、Media Mode、App Shell、Card Examples、Foundations、
Neutral、Stone、Gothic、Butter、Y2K Palette、Theme Family Artifacts、Color Studio、Palette Generator Lab，
以及 List Reorder Cases 的独立列表、Card 与 TransferList 三个场景。
List Reorder Cases 使用无站点外框的文档滚动，直接从 `@syntrofic/lab` 加载 TransferList。它支持字段转移、锁定与重排，选择器还支持暂存、应用和取消。
Chat Layout 保留长对话、编辑器操作、流式回复及独立滚动面板四个场景，并使用上游对话和本地定时回复。
Dictation Lab 使用浏览器语音识别和麦克风权限，展示实时音量、原始及校准频带和声条动画，并可调节六种起音与九组音符的合成预览。
Tap Targets 含十种真组件标本，可切换测量叠层并比较逐轴下限为 24 像素的参考框。上游建议保留出处，实时读数来自当前 Vue 控件。
Motion Examples 保留五组交互，涵盖模态框、四向弹层和表单状态、加载与进度、列表和标签页，以及可模拟减少动效的移动示例。
Media Mode 使用上游三种亮度算法和阈值、16 个纯色及 8 张原始图片的右上区域，结合 Vue MediaTheme 比较浮层控件的明暗模式。远程图片无法采样时显示状态。
App Shell 保留浮动配置面板、侧栏折叠与拖拽、三种顶栏菜单、移动抽屉模式、空导航槽位和滚动样本。配置差异写入本地 hash 深链接，页面按上游独立使用视口。
Card Examples 保留上游 37 张卡片的顺序、图表、封面原图和本地表单状态。Meta 和 WhatsApp 沿用上游的 Neutral 回退。五种示例按钮变体保留名称，当前发行主题缺少对应样式。
Foundations 从固定版本 CLI 导入六个主题，使用当前主题令牌展示颜色、间距、字体、阴影、半径、边框及动效。时长条和缓动曲线尊重系统的减少动效设置。Typography 命名空间接入上游既有的字体表实现。
Table Lab 保留四档固定种子的数据、九个可组合插件和 2.4 秒滚动测量。更新次数及耗时使用 Vue Table 生命周期计时，滚动指标使用动画帧计时。
Layout DSL 使用固定版本 CLI 的浏览器解析器与注册表，提供 81 个可搜索示例、XLE/XLO 转换、实时诊断与 TSX 输出。令牌数使用上游启发式估算。
CodeBlock Perf 使用相同的确定性 TypeScript 输入对照 ranges 与 spans，统计 Vue 提交到下一动画帧的间隔、帧率和掉帧。Markdown Perf 使用上游固定输入与 Soft Breaks 插件，比较完整及分批渲染、初次 DOM 变更、静默完成时间与匹配基线。四个性能页可通过 hash 查询 `?embed=1` 直接打开场景。
Animated Layout Perf 使用 Core 的 Collapsible 和布局动效，保留完整与窗口化列表、六次往返测量和基线保存。提交阶段按 Vue 更新计时。
Mobile Spacing 使用上游商品图、各设备尺寸、四档基准和八个令牌，保留强度调整、逐档覆盖和重置。Color Studio 使用上游色彩计算，支持品牌角色、附加色阶和复制主题定义。
Palette Generator Lab 使用上游 OKLCH 和 HCT-like 算法、锚点策略、主题色板语料和 ΔE 诊断，可复制当前候选 JSON。这三页与 Mobile Type、Tap Targets 使用全屏入口。
Theme Family Artifacts 从四份 `defineTheme` 源码生成共享 CSS、标准 ESM、类型及收据。四个主题保留嵌套继承、零差量后代、宽度适配和媒体覆盖。CLI 支持产物漂移比较和已编译的 ESM 注册表绑定。官方主题编辑器同步、注册表自动打包及完整衍生状态规则待移植。[示例收据](../apps/playground/src/website/pages/sandbox/themeFamily/sandbox-ocean-family.receipt.json)
DiffViewer Perf 从 `@syntrofic/lab` 加载差异算法和渲染器，保留统一与分栏视图、语法高亮、可见区挂载及滚动基准。计时使用 Vue 更新和浏览器绘制，实际读数待验收。
Mobile Prototypes 保留官方 23 个条目的顺序、分组和说明，使用全屏 Vue 目录及手机和平板预览。两篇浮层分析和 Table filter 的侧抽屉备选也在本地。`?p=` 位于站点 hash 路由内。窄屏使用紧凑导航。设备框内的浮层实现拖动停靠、边缘滑开与浏览器返回键，真实触摸及滚动交接待验收。
Motion Lab 总览和 14 个实验子页在本地共享慢放、减弱动效、对照、循环、重放与重置。曲线、时长及弹簧调节保留在会话内，导出使用未慢放的值。原生弹层探针检测实际 `showPopover()` 和 `@starting-style` 支持。审计证据继续使用上游发布的 core@0.7.5 快照。Live previews 包含上游十一组对照，TabList 的滑动指示器由 Vue 演示层测量实际标签几何并更新位置。
Mobile Type 保留 14 种文字角色、8 档比例和 Lift、Pin、Custom 三种适配方式，用实际 Vue 组件对照桌面和手机排版。窄屏将控制及预览依次排列。
Scroll Edge Taps 在无站点外框的页面保留 Done、Strip 和 Refresh 三个场景。Done 和 Strip 使用公开的 Lab NavigationStack，Refresh 使用 useRefreshControl。右滑和横向卡片带通过共享手势运行时协调，下拉刷新使用固定版距离、阻尼和滚动补偿。设备上的手势交接待验收。
Perf Scenes 保留六个固定输入、场景挂载与卸载按钮、数据就绪标记和基准交互。页面从 hash 深链接打开，自身没有站点页眉、页脚或滚动容器。构建包和 Playground 后，`pnpm perf:scenes` 使用 Playwright Chromium 逐场景采样，也可传入一个或多个场景 ID。`PERF_SAMPLES`、`PERF_CPU_THROTTLE` 和 `PERF_RESULTS_DIR` 可调整采样。默认结果写入 `test-results/perf`。
Nightly performance 对照七天内的历史中位数。默认分支的定时和手动运行续写历史，带维护者 `ci:run-perf` 标签的 PR 可查看比较结果。`SYNTROFIC_PERF_PRIMARY_REPOSITORY` 可指定主仓库。开启 `SYNTROFIC_PERF_POST_ISSUES` 后，连续两次超出阈值的回归可更新 GitHub Issue。
五套主题预览使用上游 21 级色阶、发行主题样式和 Vue 组件。审阅抽屉在本地显示令牌和色阶匹配，支持明暗色值、透明度、色阶吸附、实时预览、重置及复制带注释的源码片段。
独立主题编辑器的命令是 `syntrofic theme editor <command>`，由根 `package.json` 的 `bin` 指向 `scripts/syntrofic.mjs`，从 Vue 应用根目录运行。`new`、`show`、`undo` 移植固定版 `astryx experimental theme editor` 的行为、输出文本、`--json` 信封、错误码和建议命令，`set` 与 `how` 路由到各自的移植模块。所有打印的运行和修复命令都以 `syntrofic theme editor` 开头。`new <slug>` 写入 `themes/<slug>/` 的设置 JSON 和 Vue 主题源码，随后编译并写出 `src/themes/<slug>/` 应用副本和 `preview.html`。它接受 `--like`、`--png` 及 `set` 的拨盘参数。`show` 先重建与设置不符的产物，再列出设置、关键令牌的明暗解析值、配色和对比度问题，并写出 `preview.html` 与 `sheet.html`。`undo` 依据 `<slug>.history.json` 回退一步（最多保留 80 步），或移除一个设置。同一主题的命令通过 `node_modules/.cache/astryx-theme/locks` 中与上游相同的锁依次执行，Playground 预览登记使用同一位置的 `preview` 锁。`compile`、`check`、`sync`、`preview` 及 `preview add|list|remove` 分别调用下文的同步、预览和登记脚本，这些脚本仍可单独运行。
`scripts/sync-theme-editor.mjs <slug>`（即 `syntrofic theme editor sync <slug>`）同步 `themes/<slug>/` 下已编译的 Vue 主题、模块和样式到 `src/themes/<slug>/`。附 `--compile` 可先从 `<slug>.theme.ts` 及其设置模块编译产物。附 `--compile --from-settings` 可从 JSON 生成全局令牌和已有的组件覆盖，支持 Button 的六种交互状态、变体和明暗规则。`like` 可指向应用已同步并登记的 Vue 基础主题，或 `neutral`、`butter`、`chocolate`、`gothic`、`matcha`、`stone`、`y2k`。内置主题的 Vue 字形随描述符输出，本地字体和许可随 `.base-fonts.css` 同步。登记主题的函数和 VNode 注册表会在派生构建中保留，其本地依赖须在登记主题目录内。附 `--register` 可生成应用入口可导入的 `syntrofic-themes.ts` 或 `.js`，附 `--register --default` 可同时设置默认主题。`--check` 只报告产物差异。
从同一应用根目录调用 Syntrofic 的 `scripts/theme-editor-preview.mjs <slug>` 可打开独立预览。默认加载已编译主题，`--source` 加载 Vue 主题源码。`--mode` 可指定 `light`、`dark` 或 `system`，`--port` 可设本地端口。预览地址的 `overlay` 参数可选择 `tooltip`、`popover`、`menu`、`selector`、`time`、`table`、`mobile`、`submenu` 或 `button-focus`。
主题设置 `font` 可选固定版预设或自定义字体栈，并可指定 `body`、`heading` 或 `code`。编译会输出适用的 Fontsource 载入提示。颜色设置使用 `themes/<slug>/palette.config.json`，保留已有配方、自定义色阶和锚点。主题源码显式设置固定品牌色或状态色时，该颜色作为对应色阶的种子。生成的完整色阶数据写到 `themes/<slug>/tokens/<slug>.palette.json`。
加 `--static` 将 Vue 样例和本地资源打包为 `themes/<slug>/preview.html`，可直接在浏览器离线打开。加 `--png` 同时生成 `preview.png`，双模式主题在 `system` 下另生成 `preview-dark.png`。截图使用 Chromium 的 1280 × 900 视口并阻止远程资源请求。预览保留已存在的手写 HTML。
加 `--sheet` 生成 `sheet.html`，按固定版顺序显示九个分类、组件变体和三份 Vue 模板。`--section overlays` 等分区选项生成 `sheet-<section>.html`，可与 `--png` 合用。浮层样例支持逐个打开。
`--section overlays --png` 逐项打开真实浮层，并把展开内容留在各自的单元格后拍摄。该命令同时输出无需脚本的 `sheet-overlays-open.html`，双模式另有 `sheet-overlays-open-dark.html`。未能采集的已知展开场景会显示在命令输出中。
Playground 的 `#/theme-preview` 默认显示 Overview 和 Components。从 `apps/playground` 调用 `node ../../scripts/theme-editor-preview-registry.mjs add --theme <slug>` 可选用已同步登记的主题。`add --template <slug>` 追加指定 Vue 模板，`list` 列出页面地址，`remove <page>` 移除单页。同步了生成色阶的主题还可查看 Colors，页面显示各色族的种子、明暗色阶和引用令牌。编辑颜色设置后，用 `sync-theme-editor.mjs <slug> --compile --from-settings` 更新已同步的数据。
Overview 使用固定版的八个样例分区，显示主题主色、实际字体、展开的浮层以及各类组件在主题下的状态。
`add "analytics dashboard" --top 2` 使用 `.reference` 中的固定版 Astryx CLI 排名，并注册最多两个有本地 Vue 文件的候选页面。输出包含匹配理由和跳过的模板。应用框架可以用 `--template` 显式登记。
固定版的 17 个全屏实验页使用共享 PreviewShell，包括五套调色板、四个性能页、Card Examples、Dictation Lab 及目录之外的 `doc-discover`、`doc-docs`、`doc-home`、`documentation`、`showcase-components` 和 `showcase-header`。桌面、平板和手机预览使用同源 iframe，主题与明暗即时同步，工具栏提供目录、命令面板及 Vue 入口源码查看和复制。
58 个页面模板使用 `#/sandbox/templates/<id>` 打开同一套预览外框。全部 730 个 Block 都可按官方 slug 打开本地 Vue 预览和源码视图，保留 Showcase 居中卡片、普通 Block 宽高比和缩放。预览目录和审计表可打开上述本地入口。
Component Audits 复用固定版的 255 个组件及官方账本结构。Template Audits 涵盖 58 个本地 Vue 模板与 730 个固定版 CLI Block。两页提供筛选、摘要、详情抽屉和复制提示，优先读取本地账本。组件和模板可分别通过 `scripts/score-ledger.mjs` 和 `scripts/template-score-ledger.mjs` 排队、校验和记录。模板页可回退到 25 条历史记录。
组件账本的 `--check --components core/Button,lab/Schedule` 输出已有审计情况，附 `--base-ledger <path|url>` 时检查分数降低或新增 BLOCK。`--record ... --push` 使用 `SYNTROFIC_COMPONENT_WIKI_REMOTE` 指定发布目标。`--file-issues ...` 对 O/P 模式的审计创建或重开 GitHub Issue，并写回编号。用 `--repo <owner/name>` 或 `SYNTROFIC_COMPONENT_ISSUE_REPO` 选择 GitHub 目标，使用 `--dry-run` 预览操作。
官方入口是场景目录，只有各场景自己的编辑或重置操作。
[官方 Sandbox 目录源码](https://github.com/meta/astryx/blob/0b48882df9c0bf8e49c8f7306737b6972c8dcd15/apps/sandbox/src/app/sandboxPages.ts)

主题快照与品牌 SVG 需要联网抓取官方站点（见 §5），已作为静态源文件提交：
`website/theme.ts`、`website/site/brandMarks.ts`、`website/site/icons.ts`。

---

## 4. 首页几何对齐证据

在 1440×900 视口下，用 Playwright 读取官方站点与本地站点的
`getBoundingClientRect()`（绝对坐标，单位 px）：

| 元素 | 官方 | 本仓库 | Δ |
| --- | --- | --- | --- |
| Hero 区 | `0,48 1440×760` | `0,48 1440×760` | 0 |
| 白色主区起点 | `y=808`，高 2547 | `y=808`，高 2548 | +1 |
| 字标 wordmark | `460,159 520×98` | `460,159 520×98` | 0 |
| Hero H1 | `y=281`，高 104（42px） | `y=281`，高 104（42px） | 0 |
| Hero 双 CTA 行 | `x=510`，两枚 204×36 | `x=510`，两枚 204×36 | 0 |
| 特性网格 | `120,908 1200×764` | `120,908 1200×764` | 0 |
| Themes 卡 | `120,1180 379×492` | `120,1180 379×492` | 0 |
| Components 卡 | `531,908 379×372` | `531,908 379×372` | 0 |
| Agent 卡 | `531,1312 379×360` | `531,1312 379×360` | 0 |
| Templates 卡 | `941,908 379×764` | `941,908 379×764` | 0 |
| Powers 区 | `120,1772 1200×236` | `120,1772 1200×231` | -5 |
| 博客大图 | `120,2185 824×464` | `120,2184 824×464` | -1 |
| Discover CTA | `120,2887 1200×420` | `120,2884 1200×424` | -3/+4 |
| Footer | `y=3355`，高 233 | `y=3356`，高 233 | +1 |
| 整页高度 | **3588** | **3589** | +1 |

布局机制（与官方一致）：

- 内容容器 `max-width: 1200px`，页面左右 24px（1440 下 x=120）；
- Hero 渐变底 `1050px` 高，被顶部圆角 32px 的白色主区压住；
- 主区 padding `100px 0 48px`，section 间距 100px；
- 特性卡 3 列 379px / gap 32；卡片圆角 16px（`--radius-container`）。

**子页面**：官方为满宽 + 24px 页边（Components 主列 x284、宽 1132；Templates 3 列铺满 1392；
Themes 侧栏 260 @x24；Docs 正文 x342、宽 752），本地均按同一几何实现。

---

## 5. 主题与视觉还原

### 5.1 官方品牌主题 `astryx`

官方站点用的是 `data-astryx-theme="astryx"`（不在 7 套发行主题内）。本地用
`defineTheme({name:'astryx', tokens})` 运行时注入**同一套令牌**：
从官方站点 `:root` 读取全部 295 个 CSS 变量，与 `packages/core/src/styles/tokens.css`
的基准令牌 diff，得到 44 个差异项，原样写入 `website/theme.ts`（值本身已是 `light-dark(...)` 对）。

关键值：背景 `#F8F4ED/#111112`、表面 `#FFFFFF/#1F1F22`、正文 `#15110C/#DFE2E5`、
次文 `#445564/#B0B5BB`、accent（按钮）`#15110C/#DFE2E5`、品牌蓝 `#225BFF/#3D87FF`、
`--radius-container: 16px`、`--radius-element: 12px`、`--radius-page: 32px`、Figtree 字族，
以及官方响应式字号 `--font-size-*`（`min(calc(...))` 链）。

因为主题是靠**令牌**换肤，所以页面上所有已移植组件自动继承官网的色阶、圆角、字号与明暗。

### 5.2 品牌资产

- 字标 / 角标 / "Design for speed" 等装饰图形 / Meta Open Source 字标：官方内联 SVG 快照
  （`site/brandMarks.ts`，去掉官方 StyleX 原子类，颜色交给 `currentColor` 与令牌）。
- 首页轮播使用 Astryx 公开源码仓库分发的原始 WebP，随图保留官方 MIT 公告。
  主题页商品图、博客封面和 Discover 拼贴沿用官网下载的本地预览素材。
- 字体：Figtree（`@syntrofic/theme-neutral/fonts.css`，8 个 woff2），与官方一致。

### 5.3 官方 7 套主题

Themes 页把 `packages/theme-{neutral,butter,chocolate,matcha,stone,gothic,y2k}` 的
`theme.css` 全部引入（各文件选择器为 `@scope ([data-astryx-theme="<slug>"])`）。
点击主题卡片 → 右侧嵌套 `<Theme :theme="{name:'butter', __built:true}">` 输出对应 slug，
预览区（Studio 电商 mock）真实换肤。该预览由已移植的 Card/Button/TextInput/RadioList/
Selector/CheckboxInput/Table/Badge 等实际渲染，不是截图。

---

## 6. 组件复用统计

站点层共 import **43 个已移植组件 / Provider + 2 个主题/Hook 入口**（去重）：

```
AspectRatio, Avatar, Badge, Banner, Button, Card, Center, CheckboxInput, Divider,
Grid, Icon, Kbd, Link, List, ListItem, Markdown, MetadataList, MetadataListItem,
NumberInput, ProgressBar, RadioList, RadioListItem, SegmentedControl,
SegmentedControlItem, Selector, Skeleton, Slider, Spinner, HStack, StackItem, VStack,
StatusDot, Switch, Tab, TabList, Table, Heading, Text, TextArea, TextInput,
ToastViewport, Token, Theme
```

另有 `defineTheme`、`useToast`。站点层没有新的设计系统组件：Header/Footer/页面分区属于
应用壳与页面布局（与官方站点自身的 AppShell/页面代码同级），内部控件全部复用组件库。

---

## 7. 已知差异 / 未覆盖

| # | 项 | 现状 | 原因 / 影响 |
| --- | --- | --- | --- |
| 1 | 模板预览 | 58 个官方模板均已接入。首批五个使用本地截图，新增模板使用只读的 Vue 实时缩略图 | 新增模板的呈现与交互待在浏览器中验证 |
| 2 | Components 页 live preview | 174 个卡片均配置真实组件示例。40 个保留原有手写预览，134 个使用库 fixtures 和组合示例 | 浮层由预览按钮打开，provider 和辅助组件在有可见内容的组合中展示。此次仅核对源码与生成数据 |
| 3 | Docs | 316 个本地英文文档入口，包括 124 篇指南、33 个主题与参考索引、156 个 CLI 参考条目以及 3 个上游包参考 | 支持官网扁平指南路径和旧版 CLI 指南路径。图标定义索引涵盖 203 个定义、29 个 Core 内建名称与 193 个随附模板映射。Theming 总览链接到两篇独立指南。Canary 包文档及其它语言版本尚未纳入 |
| 4 | Community / Blog / Changelog | Changelog 收录三个稳定上游包截至 0.7.17 的 149 条版本记录。Blog 提供 16 篇已发布文章、RSS、纯文本和标题复制链接。Community 对应官方贡献流程、资源分类、头像墙与社交目标 | Community 的贡献者数据保留上游备用头像。博客静态端点使用发布快照中的同一批文章 |
| 5 | 顶栏 Search | 搜索按钮或 Ctrl/⌘ + K 打开搜索。方向键选择，Enter 跳转，Escape 关闭 | 本地索引包括指南正文及代码、图标名称和关键词、组件描述、模板描述和页面入口。索引随搜索面板按需加载 |
| 6 | 首页主题轮播 | Astryx → Matcha → Butter → Gothic → Y2K，支持分页、触摸滑动和 4.5 秒桌面轮播。浮动卡片按官方首次入场时序，切换主题时在原位更新。 | 在窄屏、页面隐藏、减少动效、悬停及聚焦时暂停。窄屏继续呈现 Vue 版的紧凑商品预览。五种主题均使用公开 MIT 仓库的首页原图。 |
| 7 | 图片来源 | 首页轮播商品原图与头像来自官方 [公共源码快照](https://github.com/meta/astryx/tree/0b48882df9c0bf8e49c8f7306737b6972c8dcd15/apps/docsite/public/landing/hero)，其 MIT 公告随 `public/website/hero/` 保存。所有商品图和循环出现的 Ami Pena 头像均与 `v0.7.17` 标签中的文件一致。 | 其余先前从官方站点取用的图片仍仅作本地预览与对比。 |
| 8 | 主题机制差异 | `defineTheme` 运行时注入（官方站点用预构建 theme.css） | 令牌值逐一取自官方计算样式，视觉一致；`docs/parity/Theme.md` 已登记主题引擎裁剪范围 |
| 9 | Storybook / Sandbox / Canary docs | Vue Storybook 已登记固定版的 3,029 个故事。本地 Sandbox 收录 730 个 CLI Block。Canary 使用独立发布站点。 | Storybook 装饰器、运行时 API 提取、部分 `play`、插件面板和自动无障碍检查待对齐。CLI Block 待浏览器验收，Lab 和通用工具链仍有差异。 |

---

Community 以 [Astryx v0.7.17 的公开 Community 源码](https://github.com/meta/astryx/blob/v0.7.17/apps/docsite/src/app/%28site%29/community/page.tsx) 为准。上游使用服务端小时缓存，本地静态站点在浏览器读取同一公开接口。现有 Community 截图来自换版前。

## 8. 验收

下表记录站点初版验收。指南、搜索与首页轮播更新仅进行源码核对。

| 项 | 命令 / 方式 | 结果 |
| --- | --- | --- |
| 生产构建 | `cd apps/playground && ../../node_modules/.bin/vite build` | ✅ `✓ built in ~0.6s`，无大 chunk 警告（首页/子页面按路由懒加载） |
| 控制台 | Playwright 逐页监听 `pageerror` / `console.error` | ✅ 7 个路由均为 **0 error** |
| 首屏几何 | §4 对比表 | ✅ 整页高度 3589 vs 官方 3588 |
| 深色模式 | 顶栏模式切换 + 全页截图 | ✅ `docs/assets/website/home-dark.png` |
| 移动端 | 390×844 视口 | ✅ 导航折叠、Hero 装饰隐藏、栅格单列 |
| 主题切换 | Themes 页点击 7 套主题 | ✅ Studio 预览实时换肤 |
| 模板播放 | `#/playground/<id>` | ✅ 5 个模板均可直接进入并渲染 |

截图（`docs/assets/website/`）：
[home.png](assets/website/home.png)、[home-dark.png](assets/website/home-dark.png)、
[components.png](assets/website/components.png)、[templates.png](assets/website/templates.png)、
[themes.png](assets/website/themes.png)、[docs.png](assets/website/docs.png)、
[playground.png](assets/website/playground.png)、[community.png](assets/website/community.png)、
[compare-home.png](assets/website/compare-home.png)（左：官方站点截图；右：本地 Vue 3 复刻，同宽缩放对比）。

---

## 9. 与阶段一（Templates）的关系

- Playground 保留首批五个模板，并新增认证、设置、内容、导航、图库和表单模板。可以从 **`#/playground`** 的选择器或 Templates 卡片打开，所有已移植模板均有 `#/playground/<id>` 路由。
- `docs/templates.md` 记录的模板层复用组件、替代登记与构建修复继续有效；
  首批五个模板仍沿用原有实现。
