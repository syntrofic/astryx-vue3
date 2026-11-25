# 官方页面模板（Templates）的 Vue 3 移植

> 状态：**58 个官方页面模板均已接入 Playground**，Vue 源码位于 `apps/playground/src/templates/`。
> 事实来源：`@astryxdesign/cli@0.7.17` 内置的
> `assets/templates/pages/`（与官方文档站 <https://astryx.atmeta.com/templates> 同一套源码；
> 本文以包内 `page.tsx` 为准）。
> 所属 Tier：**Tier 5（应用骨架与数据）**，见 [00-overview.md](00-overview.md) §3。

---

## 1. 为什么放在 `apps/playground/` 而不是 `packages/core/`

| 维度 | 说明 |
| --- | --- |
| 官方归属 | 官方 Templates 随 **CLI 的 assets** 分发（`@astryxdesign/cli/assets/templates/`），并**不在** `@astryxdesign/core` 的公共 API / 导出集合里。它是「页面级组合示例」，不是组件契约。 |
| 依赖面 | 模板依赖 app 级基础设施：主题 Provider（`Theme`）、i18n Provider、`ToastViewport`、路由/模板切换。把这些塞进 core 会让库暴露 app 职责。 |
| 门禁隔离 | core 的 `typecheck` / `vitest` / `parity:css` / `parity:dom` 以「组件」为单位；模板是组合层，不参与 parity，也不应产生组件契约噪声。 |
| 构建形态 | 模板需要页面级布局（`height: 100%`、滚动容器、按需 chunk）。放在 playground 才能用 Vite 的 code-splitting（`defineAsyncComponent`）按模板切 chunk。 |
| 复用方式 | 模板**只 import `@syntrofic/core` 已移植的组件/composables**，没有任何自造的设计系统组件（模板局部唯一的自定义元素是图例色块 `<span class="tpl-legend-dot">`，见 §6）。 |

目录结构：

```
apps/playground/src/
  App.vue                      # 挂载入口：Theme + i18n Provider + ToastViewport + 模板切换器
  templates/
    settings/SettingsTemplate.vue
    contact-form/ContactFormTemplate.vue
    table-page/TablePageTemplate.vue + invoiceData.ts
    dashboard/DashboardTemplate.vue + dashboardData.ts + ActiveUsersChart.vue + DashboardSparkline.vue
    login-card/LoginCardTemplate.vue
    login/LoginTemplate.vue
    login-split/LoginSplitTemplate.vue
    login-sso/LoginSSOTemplate.vue
    settings-dialog/SettingsDialogTemplate.vue + settingsData.ts
    settings-sidebar/SettingsSidebarTemplate.vue + sidebarData.ts
    blank/BlankTemplate.vue
    centered-hero/CenteredHeroTemplate.vue
    shell-nav/ShellNavTemplate.vue
    shell-side-nav/ShellSideNavTemplate.vue + ConversationRow.vue
    shell-top-nav/ShellTopNavTemplate.vue
    gallery-hero/GalleryHeroTemplate.vue
    classic-gallery/ClassicGalleryTemplate.vue
    side-gallery/SideGalleryTemplate.vue
    mixed-gallery/MixedGalleryTemplate.vue
    form-two-column/FormTwoColumnTemplate.vue + data.ts
    form-wizard-inline/FormWizardInlineTemplate.vue + data.ts
    form-wizard-vertical/FormWizardVerticalTemplate.vue + data.ts
    form-wizard-dialog/FormWizardDialogTemplate.vue + data.ts
    form-wizard/FormWizardTemplate.vue + data.ts
    payment-form/PaymentFormTemplate.vue + PaymentAddressFields.vue + PaymentOrderSummary.vue
    checkout-wizard/CheckoutWizardTemplate.vue + CheckoutShippingFields.vue
    product-gallery/ProductGalleryTemplate.vue
    product-detail/ProductDetailTemplate.vue
    shared/composables.ts      # 仅一处相对路径复用 core composables（见 §6）
```

---

## 2. 模板清单

| # | 模板 id | 官方 name / category | 官方源码 | Vue 文件 | 覆盖的典型组合 |
| --- | --- | --- | --- | --- | --- |
| 1 | `settings` | Settings Form · Settings - Form | `pages/settings/page.tsx`（283 行） | `templates/settings/SettingsTemplate.vue` | **设置页**：Layout 五槽位 + 侧栏导航（窄屏折成 TabList）+ 分组表单 + 保存 Toast |
| 2 | `contact-form` | Contact Form · Form - Basic | `pages/contact-form/page.tsx`（297 行） | `templates/contact-form/ContactFormTemplate.vue` | **表单页**：单列分组表单，混排 TextInput / Selector / RadioList / TextArea / CheckboxInput / Token 多选 / 校验状态 / Banner 错误 |
| 3 | `table-page` | Searchable Table · Table - Basic | `pages/table-page/page.tsx`（1010 行） | `templates/table-page/TablePageTemplate.vue` | **列表-详情页**：记录级 MetadataList + 三路收窄（搜索 / 分段 / 分类）+ 可排序 Table + 行内 HoverCard 详情 + 由可见行重算的合计 + 过滤态 Banner / 空态 EmptyState |
| 4 | `dashboard` | Analytics Dashboard · Dashboard - Analytics | `pages/dashboard/page.tsx`（850 行） | `templates/dashboard/DashboardTemplate.vue` | **仪表盘**：标题卡（指标 + 走势）、Demographics 分片、Engagement 双表；数据层与官方逐字一致 |
| 5 | `login-card` | Login Card · Login - Card | `pages/login-card/page.tsx`（231 行） | `templates/login-card/LoginCardTemplate.vue` | **认证页**：居中 Card 登录表单 + 品牌 SVG 登录按钮 + Divider + 错误状态 + 法律链接 |
| 6 | `login` | Basic Login · Login - Basic | `pages/login/page.tsx`（99 行） | `templates/login/LoginTemplate.vue` | 两字段校验、错误 Banner、两秒提交加载态 |
| 7 | `login-split` | Login Split · Login - Split | `pages/login-split/page.tsx`（288 行） | `templates/login-split/LoginSplitTemplate.vue` | 响应式双栏、官方媒体、Apple/Google 演示 Toast、登录成功状态 |
| 8 | `login-sso` | Login SSO · Login - SSO | `pages/login-sso/page.tsx`（284 行） | `templates/login-sso/LoginSSOTemplate.vue` | 五个官方域名映射、邮箱键盘提交、供应商确认与密码回退 |
| 9 | `settings-dialog` | Settings Dialog · Settings - Dialog | `pages/settings-dialog/page.tsx`（2785 行） | `templates/settings-dialog/SettingsDialogTemplate.vue` | 十个面板、设置搜索和键盘导航、外观预览、快捷键录制和重置、删除确认 |
| 10 | `settings-sidebar` | Settings Panels · Settings - Panels | `pages/settings-sidebar/page.tsx`（892 行） | `templates/settings-sidebar/SettingsSidebarTemplate.vue` | 四个已实现的设置面板、桌面侧栏和手机导航、行内编辑、安全记录、隐私开关 |
| 11 | `blank` | Blank · Shell - Blank | `pages/blank/page.tsx`（20 行） | `templates/blank/BlankTemplate.vue` | 官方起始页，包含 Layout 和标题 |
| 12 | `centered-hero` | Centered Hero · Gallery - Hero | `pages/centered-hero/page.tsx`（83 行） | `templates/centered-hero/CenteredHeroTemplate.vue` | 居中标题、操作按钮、16:9 官方横幅 |
| 13 | `shell-nav` | Shell Nav · Shell - Top Nav + Left Sidebar | `pages/shell-nav/page.tsx`（349 行） | `templates/shell-nav/ShellNavTemplate.vue` | 工作室菜单、可调整宽度的文件树、Ctrl/⌘+K 命令面板、Run 和 Share 演示 |
| 14 | `shell-side-nav` | Side Nav · Shell - Left Sidebar | `pages/shell-side-nav/page.tsx`（265 行） | `templates/shell-side-nav/ShellSideNavTemplate.vue` | 工作区折叠、对话状态、悬停或聚焦时显示操作、删除确认 |
| 15 | `shell-top-nav` | Top Nav · Shell - Top Nav | `pages/shell-top-nav/page.tsx`（250 行） | `templates/shell-top-nav/ShellTopNavTemplate.vue` | 店面双 Mega Menu、官方图片、特色区块锚点、搜索和结账演示 |
| 16 | `gallery-hero` | Gallery Hero · Gallery - Hero | `pages/gallery-hero/page.tsx`（101 行） | `templates/gallery-hero/GalleryHeroTemplate.vue` | 共用居中 Hero 文案与操作，三个 4:5 图片 |
| 17 | `classic-gallery` | Classic Gallery · Gallery - Basic | `pages/classic-gallery/page.tsx`（161 行） | `templates/classic-gallery/ClassicGalleryTemplate.vue` | 四个可用键盘切换的分类、十张原图、统一 3:2 裁切 |
| 18 | `side-gallery` | Side Gallery · Gallery - Side | `pages/side-gallery/page.tsx`（145 行） | `templates/side-gallery/SideGalleryTemplate.vue` | 文案与九宫格并排，窄屏堆叠，保留三项统计 |
| 19 | `mixed-gallery` | Mixed Gallery · Gallery - Mixed | `pages/mixed-gallery/page.tsx`（168 行） | `templates/mixed-gallery/MixedGalleryTemplate.vue` | 宽图跨两列，内容区 720px 以下改为单列，沿用五张原图 |
| 20 | `form-two-column` | Two-column Form · Form - Two-column | `pages/form-two-column/page.tsx`（239 行） | `templates/form-two-column/FormTwoColumnTemplate.vue` | 官方双列联系表单、必填校验、事项和预算选择、邮件入口 |
| 21 | `form-wizard-inline` | Inline Wizard · Form - Wizard Inline | `pages/form-wizard-inline/page.tsx`（939 行） | `templates/form-wizard-inline/FormWizardInlineTemplate.vue` | CI 模拟配置、计时检查、资源不足时回退修改、复核启用 |
| 22 | `form-wizard-vertical` | Vertical Wizard · Form - Wizard Vertical | `pages/form-wizard-vertical/page.tsx`（1427 行） | `templates/form-wizard-vertical/FormWizardVerticalTemplate.vue` | 五步有声书发布、条件验证、焦点帮助、文件输入、地区与协议、复核 |
| 23 | `form-wizard-dialog` | Dialog Wizard · Form - Wizard Dialog | `pages/form-wizard-dialog/page.tsx`（591 行） | `templates/form-wizard-dialog/FormWizardDialogTemplate.vue` | 三步报告计划、时区日期、附件和收件人选择、提交复位 |
| 24 | `form-wizard` | Form Wizard · Form - Wizard | `pages/form-wizard/page.tsx`（875 行） | `templates/form-wizard/FormWizardTemplate.vue` | 工作区配置、可跳过的邀请步骤、席位和附加项计价、跨步骤校验 |
| 25 | `table` | Simple Table · Table - Basic | `pages/table/page.tsx`（599 行） | `templates/table/SimpleTableTemplate.vue` | 16 位成员、排序和选择、状态更新、复制邮箱、角色批量更新和移除确认 |
| 26 | `table-grouped` | Grouped Table | `pages/table-grouped/page.tsx`（1206 行） | `templates/table-grouped/TableGroupedTemplate.vue` | 30 项任务、可折叠分组、PowerSearch、任务详情和新建入口 |
| 27 | `payment-form` | Checkout Form · Form - Checkout | `pages/payment-form/page.tsx`（1063 行） | `templates/payment-form/PaymentFormTemplate.vue` | 单页订单、配送和独立账单地址、快捷支付演示、礼物留言及商品摘要 |
| 28 | `checkout-wizard` | Checkout Wizard · Form - Checkout | `pages/checkout-wizard/page.tsx`（1164 行） | `templates/checkout-wizard/CheckoutWizardTemplate.vue` | 四步结账、商品增减和优惠、区域地址验证、配送选择、本地确认 |
| 29 | `table-tree` | Tree Table | `pages/table-tree/page.tsx`（1786 行） | `templates/table-tree/TableTreeTemplate.vue` | 仓库目录搜索、树形导航、同层排序、列宽、README 标签页 |
| 30 | `dashboard-scorecard` | Executive Summary Dashboard | `pages/dashboard-scorecard/page.tsx`（920 行） | `templates/dashboard-scorecard/DashboardScorecardTemplate.vue` | 周/月/季指标、目标与关键结果、四条趋势、窄屏布局 |
| 31 | `dashboard-progress` | Project Status Dashboard | `pages/dashboard-progress/page.tsx`（1147 行） | `templates/dashboard-progress/DashboardProgressTemplate.vue` | 阶段筛选、里程碑、故事点、燃尽、风险及工作流 |
| 32 | `dashboard-alert-rail` | Service Monitoring Dashboard | `pages/dashboard-alert-rail/page.tsx`（1592 行） | `templates/dashboard-alert-rail/DashboardAlertRailTemplate.vue` | 时段、环境和地区筛选，服务、告警及 90 天运行时间 |
| 33 | `product-gallery` | Product Gallery · Gallery - Product | `pages/product-gallery/page.tsx`（161 行） | `templates/product-gallery/ProductGalleryTemplate.vue` | 六个官方商品、可重排网格、商品名称和金额 |
| 34 | `product-detail` | Product Detail · Content - Product Detail | `pages/product-detail/page.tsx`（334 行） | `templates/product-detail/ProductDetailTemplate.vue` | 可选图片、釉色、表面处理和数量，折叠产品详情与购物演示 |
| 35 | `dashboard-composition` | Portfolio Dashboard | `pages/dashboard-composition/page.tsx`（797 行） | `templates/dashboard-composition/DashboardCompositionTemplate.vue` | 投资组合面积图、持仓、指数、股票表 |
| 36 | `dashboard-comparison` | Data Dashboard | `pages/dashboard-comparison/page.tsx`（908 行） | `templates/dashboard-comparison/DashboardComparisonTemplate.vue` | 周期指标、设备趋势、人群分布、获客表 |
| 37 | `dashboard-cohort-funnel` | Funnel & Cohort Dashboard | `pages/dashboard-cohort-funnel/page.tsx`（923 行） | `templates/dashboard-cohort-funnel/DashboardCohortFunnelTemplate.vue` | 分群漏斗、访客量、转换趋势、留存矩阵 |
| 38 | `table-collapsible` | Collapsible Table | `pages/table-collapsible/page.tsx`（1474 行） | `templates/table-collapsible/TableCollapsibleTemplate.vue` | 13 个账户、时间范围、分组排序和折叠、联动图表 |
| 39 | `documentation` | Documentation Catalog | `pages/documentation/page.tsx`（292 行） | `templates/documentation/DocumentationTemplate.vue` | 响应式目录、移动版 Hero、预览卡和打开文档演示 |
| 40 | `table-comparison` | Comparison Table | `pages/table-comparison/page.tsx`（1458 行） | `templates/table-comparison/TableComparisonTemplate.vue` | 动态模型列、固定规格、分组折叠、优选标记和运行时间 |
| 41 | `detail-page` | Order Detail | `pages/detail-page/page.tsx`（724 行） | `templates/detail-page/DetailPageTemplate.vue` | 订单商品、发票和活动，桌面详情栏及本地退款演示 |
| 42 | `work-item-detail` | Work Item Detail | `pages/work-item-detail/page.tsx`（982 行） | `templates/work-item-detail/WorkItemDetailTemplate.vue` | 可编辑任务属性、子任务进度、附件确认和评论演示 |
| 43 | `documentation-design` | Documentation Design | `pages/documentation-design/page.tsx`（757 行） | `templates/documentation-design/DocumentationDesignTemplate.vue` | 响应式目录、组件预览和 Vue 插槽示例 |
| 44 | `documentation-technical` | Documentation Technical | `pages/documentation-technical/page.tsx`（315 行） | `templates/documentation-technical/DocumentationTechnicalTemplate.vue` | 官方入门内容、目录、复制提示词与代码 |
| 45 | `library` | Card Grid | `pages/library/page.tsx`（483 行） | `templates/library/LibraryTemplate.vue` | 30 张封面、类别筛选、名称和描述搜索、三种排序 |
| 46 | `table-inbox` | Inbox Table | `pages/table-inbox/page.tsx`（2842 行） | `templates/table-inbox/TableInboxTemplate.vue` | 队列和未读状态、可拖详情、附件图集、线程草稿及回复演示 |
| 47 | `ai-chat-landing` | AI Chat Landing | `pages/ai-chat-landing/page.tsx`（496 行） | `templates/ai-chat-landing/AIChatLandingTemplate.vue` | 建议与模式、引用和斜杠命令、附件、口述和发送演示 |
| 48 | `file-explorer` | File Explorer | `pages/file-explorer/page.tsx`（605 行） | `templates/file-explorer/FileExplorerTemplate.vue` | 本地文件系统、逐列导航、文件信息与工具栏演示 |
| 49 | `ide` | IDE | `pages/ide/page.tsx`（513 行） | `templates/ide/IDETemplate.vue` | 文件树搜索、属性与历史、可折叠和调节尺寸的三个面板、静态代码和终端输出 |
| 50 | `editor` | Page Editor | `pages/editor/page.tsx`（995 行） | `templates/editor/EditorTemplate.vue` | 页面标题、七类内容块、属性编辑、顺序调整、视口预览和移动端编辑对话框 |
| 51 | `theme-showcase` | Theme Showcase | `pages/theme-showcase/page.tsx`（1387 行） | `templates/theme-showcase/ThemeShowcaseTemplate.vue` | 七套主题和可用明暗模式、商品、结账、聊天、库存筛选和收入活动 |
| 52 | `table-filter` | Filterable Table | `pages/table-filter/page.tsx`（4667 行） | `templates/table-filter/TableFilterTemplate.vue` | 维修工单、保存视图、搜索和筛选、分组、批量操作及响应式详情 |
| 53 | `course-detail` | Course Detail | `pages/course-detail/page.tsx`（743 行） | `templates/course-detail/CourseDetailTemplate.vue` | 课程大纲、评论与常见问题、自学时长与批次报名演示 |
| 54 | `ai-chat` | AI Chat Conversation | `pages/ai-chat/page.tsx`（881 行） | `templates/ai-chat/AIChatConversationTemplate.vue` | 消息和工具调用、代码示例、可拖文档区及手机全屏文档 |
| 55 | `incident-console` | Incident Console | `pages/incident-console/page.tsx`（680 行） | `templates/incident-console/IncidentConsoleTemplate.vue` | 事故时间线、分组与搜索、状态流转及响应式详情 |
| 56 | `kanban-board` | Kanban Board | `pages/kanban-board/page.tsx`（881 行） | `templates/kanban-board/KanbanBoardTemplate.vue` | 列内排序、跨列拖放、触摸长按及菜单移动 |
| 57 | `messaging-shell` | Messaging Shell | `pages/messaging-shell/page.tsx`（664 行） | `templates/messaging-shell/MessagingShellTemplate.vue` | 会话和频道、搜索未读、回复串、移动端抽屉 |
| 58 | `canvas-editor` | Canvas Editor | `pages/canvas-editor/page.tsx`（3036 行） | `templates/canvas-editor/CanvasEditorTemplate.vue` | 文档标签、画布缩放、可调两侧栏、图层锁定、分段排版控制、可键盘操作的 HSV 拾色器、图片滤镜 |

认证模板可以从 Templates 进入，也可直达 `#/playground/login`、`#/playground/login-split`、`#/playground/login-sso`。媒体由本地 `public/template-assets/` 提供，来源为官方模板预览。登录图标使用 CLI 默认的 Heroicons 24px outline 映射。登录和 SSO 都是演示，凭证不会发送到服务端。

设置模板复用 CLI 的面板、字段、默认值和搜索词。Playground 中可关闭并重开 Settings Dialog。设置模板使用 CLI 的 24px outline 图标；Centered Hero 的操作保留为模板示例链接。

Shell 模板复用 CLI 的文件树、工作区、菜单、分类、官方配图和演示行为。内容区的静态卡片沿用 CLI 对编辑器、聊天和商店的示意图。Playground 额外在文件树和对话列表中保持当前选择，商店特色链接在本地模板内定位。

图库复用 `GalleryPhoto` 的裁切与容器，并共用 Centered Hero 和 Gallery Hero 的标题与示例按钮。官方图片在 `public/template-assets/` 本地按需加载。示例 CTA 保留 CLI 的空目标链接，图库分类由组件状态驱动。

五个表单沿用 CLI 数据、默认状态与演示动作。CI 检查只运行本地计时逻辑；报告调度、发布、外部账户和操作 Toast 都是演示。

两个支付页复用官方商品、金额格式、地址验证和银行卡字段。窄容器先呈现订单摘要再呈现表单，键盘顺序随之变化。单页表单保留配送、促销、快捷支付和确认移除的演示动作，数量会即时更新小计、税和总价。向导提供步进数量、国家对应的地址校验、可搜索的州选择和本地优惠；空车及字段错误会将焦点移到需要处理的位置。完成只更新本地状态并清空卡片字段。

单页版使用项目内深色文字的 Google Pay 标志和白底按钮。两页明确标注支付为本地演示。向导继续使用 Vue 版更严格的卡号字符和有效月份检查。

商品模板使用 CLI 的原图和商品文案。详情页支持图片切换、釉色和表面处理、数量加减，以及材质、配送退货与尺寸的折叠内容。购物按钮为本地 Toast 演示。

Analytics Dashboard 使用官方示例数据，用 SVG 渲染折线和迷你走势，人口分布使用单行堆叠条。其他仪表盘的折线、面积图与迷你趋势图在挂载后由 Canvas 绘制，主图支持指针和方向键取值。

Inbox 按列表的实际内容宽度调整列，按主输入能否悬停切换行操作，标签放不下时显示计数。撰写面板保留线程草稿及 Cc、Bcc，发送沿用官方提示并保留面板和草稿。阅读窗支持 Reply、Reply all 和可缩放附件图集。邮件操作采用官方映射的 24px Heroicons，批量操作栏和阅读窗仍由 Vue 布局实现。Filterable Table 已支持按组加载与键鼠调列，溢出筛选栏和视图菜单仍有布局差异。

Canvas Editor 使用官方海报、图层数据和 Lucide 字形映射。海报保持 1080 × 1920 的浅色画板，照片以 cover 铺满，日期与标题共用一列，由标题的垂直对齐控制整列。文字样式和照片滤镜即时反映在画布上。位置、尺寸、图层盒样式、字体选择、字重和图像适配值按官方示例存入属性状态。HSV 拾色器提供拖动、方向键和十六进制输入。剪贴板、翻转、导出等操作沿用官方演示反馈，图片选择显示所选文件名。Page Editor 的内容块在本地更新，新增纯文本块支持多行编辑，图层通过可选中的列表重排和删除，移动端通过带标题和关闭按钮的全屏对话框编辑。图片块沿用 CLI 样例的占位。Theme Showcase 复用图库图片和主题样式。登录、结账与聊天使用本地演示数据。技术文档保留官方 React 入门代码，设计文档使用 Vue 示例。本文原有验收记录适用于最初五个模板，新增模板只核对了源码。

选型理由：这 5 个官方模板恰好覆盖任务要求的四类典型组合（设置/表单、列表-详情、仪表盘/卡片网格、认证/空状态），
其中「空状态」由 `table-page` 的 `EmptyState` + 过滤告警 `Banner` 覆盖。

---

## 3. 运行方式

环境（仓库根）：

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
```

开发服务器（Vite，端口 5199）。**当前入口是 Astryx 官网复刻**（见 [website.md](website.md)），
模板画廊保留在官网的 Playground 路由：

```bash
cd /Users/fengyuchen/Desktop/syntrofic-ui
node $PNPM dev          # = pnpm --filter @syntrofic/playground dev
# 或直接：
cd apps/playground && ../../node_modules/.bin/vite
# 打开 http://localhost:5199/#/playground
# 直达某个模板：http://localhost:5199/#/playground/settings（contact-form / table-page / dashboard / login-card）
```

生产构建（本任务验收命令）：

```bash
cd /Users/fengyuchen/Desktop/syntrofic-ui/apps/playground
../../node_modules/.bin/vite build
```

页面行为：

- 顶部的 **Template** 选择器切换到可直达的模板 URL，首次切换时异步加载对应模板。
- **Color mode** 切换 `light` / `dark`（`<Theme mode>`，neutral 主题支持两种模式）；
- **Language** 切换 `en` / `zh-CN` / `fr-FR`：模板内用 `useLocale()` 驱动的
  `Intl.NumberFormat` 会实时改变数字/货币格式（例如 table-page 的金额、dashboard 的用户数），
  Astryx 组件内部文案（aria-label、空态等）也随 Provider 切换；
- 模板内所有「Demo: …」操作会通过 `ToastViewport` 弹出官方同款 Toast。

---

## 4. 主题与 i18n 的接线

```vue
<!-- App.vue（节选） -->
<ToastViewport>
  <Theme :theme="neutralTheme" :mode="mode">
    <InternationalizationProvider :locale="locale" :messages="messages" :dir="dir">
      <div class="tpl-app" :dir="dir"> … </div>
    </InternationalizationProvider>
  </Theme>
</ToastViewport>
```

- `neutralTheme = {name: themeName, __built: true, tokens: {}}`：官方 `@syntrofic/theme-neutral`
  的 `theme.css` 由 `apps/playground/src/globals.css` vendor 进来；`__built` 让 `Theme`
  跳过运行时样式注入，只输出 `data-astryx-theme="neutral"` 等契约属性（与官方「已构建主题」用法一致）。
- i18n：`en` 使用 core 内建的 English fallback（无需 messages）；`zh-CN` / `fr-FR` 使用官方
  shipped catalog（`@syntrofic/core/locales/<tag>.generated`）。官方共 31 份 locale，
  playground 只静态引入演示用的两份以保持产物干净；真实应用可改用
  `shippedLocaleLoaders` 按需 `import()`。
- 模板侧 i18n 示范：`table-page` 的金额与 `dashboard` 的计数都用 `useLocale()` 派生
  `Intl.NumberFormat`（官方固定 `en-US` 并在源码注释里建议「真实应用换成 viewer 的 locale」，
  Vue 版按该建议接线），因此语言切换是可见、可验证的。

---

## 5. Vue 与官方 React 版的差异（按模板）

通用差异（所有模板）：

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `useState` / `useMemo` | `ref` / `shallowRef` / `computed` | 状态与派生值等价 |
| `showToast(...)`（`useToast`） | 同名 | Toast 宿主为 `<ToastViewport>` |
| `onChange={setX}` | `v-model:value="x"` 或 `@update:value` | 受控输入统一走 `update:value` |
| Layout 的 `header/start/content` ReactNode props | 同名具名插槽 | 见 `Layout/README.md` |
| `ReactNode` 内容 props | prop（字符串/VNode）+ 同名插槽 | 插槽优先 |
| `className` / `style` / `onClick` | attrs 透传 | ADR-5 |
| `vAlign` / `hAlign` | **必须写 camelCase `vAlign`** | `v-align="center"` 会被 Vue 当作指令 `v-align`（运行时警告 `Failed to resolve directive: align`），这是模板层最容易踩的坑 |

逐模板：

### 5.1 settings
- `useMediaQuery('(max-width: 768px)')` 直接复用 core composables（相对路径，见 §6）。
- Typeahead 使用 `SearchableItem | null`，保留上游条目 ID 和 `SearchIcon`。

### 5.2 contact-form
- `RocketIcon`、`AdjustmentsIcon` 和 `RaiseHandIcon` 使用 CLI 对应的 Heroicons 24px 轮廓字形。
- `errors` 由「每次渲染重算的对象」改为 `computed`。
- `Token` 的可点击语义用官方 `onClick` prop（Vue 写成 `:on-click`）。

### 5.3 table-page
| 官方 | Vue 版替代 | 原因 |
| --- | --- | --- |
| 列筛选弹层 | Description、Category、Qty 的列头用 `useTableFiltering` 渲染 | 弹层草稿由 Apply 提交，Reset 清除该列 |
| 行级 hover 详情 | `useHoverCard` 指向整行 `<tr>`，悬停或键盘聚焦打开 | 从 Description 单元格定位行元素 |
| `useTableSortableState`（返回快照式 getter） | `shallowRef` 排序状态 + `computed` 排序副本；表头控件仍用已移植 `useTableSortable` | 该 hook 的 getter 解构/快照语义在 Vue 响应式下不会随排序更新 |
| `Intl.NumberFormat('en-US')` 固定 locale | `useLocale()` 派生（i18n 示范） | 官方注释即建议真实应用这样做 |
| `useFlushEdges`（官方插件） | 同形插件对象（`transformHeaderCell` / `transformBodyCell` 内联 padding 归零） | 插件 API 一致，无需自造组件 |
| `usePowerSearchConfig` + `toSearchFilters` | 使用同一个 PowerSearch 配置定义列编辑器和筛选谓词 | 过滤后行数、金额和提示取自同一份数据 |

### 5.4 dashboard
Vue 版用 SVG 和 CSS 实现 CLI 示例的三类图表，直接复用 `dashboard/dashboardData.ts`。

| 官方图表 | Vue 实现 |
| --- | --- |
| Active users（96 点 × 3 序列） | 300px 高的线性折线图，X 轴按实际标签宽度从末尾保留可容纳的时标。Y 轴为 0–120，步长 20。悬停或触摸滑动选择最近样本，显示垂直参考线、各序列数据点和提示卡。方向键逐点导航，Enter 切换提示卡，读屏实时报告当前样本 |
| Sparkline（每张指标卡 30 点） | 40px 高的蓝色线性折线，采用 5px 图表边距和从零起的自适应五刻度纵轴 |
| Region / Role 单行堆叠条 | 24px 高，各分片按数值占比排列，两端圆角，下方显示原图例和百分比 |

- 提示卡使用实际测量尺寸，按可用绘图区向左右或上下翻转。入场绘线及提示卡位移会遵循减少动效设置。SVG 文本度量、各浏览器合成触摸事件的顺序和 CSS 动画插值仍可能与 Recharts 不同。
- 刷新与趋势箭头使用 CLI 的 24px outline 字形。Analytics Dashboard、Dashboard Progress 和 Dashboard Comparison 的已有图例使用 24px solid Stop 字形及各系列令牌颜色。
- `VisuallyHidden as="h1"` 原样保留（页面仍有一个可访问的 h1）。

### 5.5 login-card
- `PackageIcon` 复用 CLI 映射的 Heroicons Cube 字形。
- Apple / Google 品牌 mark 在官方源码里就是**内联 SVG**（非设计系统组件），原样保留为内联 `<svg>`。
- 官方 2s 后失败的登录模拟 → 同逻辑，并增加 `onUnmounted` 清定时器（Vue 生命周期差异）。

---

## 6. 复用统计与「不得自造组件」核对

模板层共 import **42 个已移植组件 / Provider**（去重）：

```
Banner, Button, Card, Center, CheckboxInput, Divider, EmptyState, Grid, HoverCard,
Icon, InternationalizationProvider, Layout, LayoutContent, LayoutHeader, LayoutPanel,
Link, List, ListItem, MetadataList, MetadataListItem, ProgressBar, RadioList,
RadioListItem, Section, SegmentedControl, SegmentedControlItem, Selector, HStack,
VStack, StackItem, Tab, TabList, Table, Heading, Text, TextArea, TextInput,
Theme, ToastViewport, Token, Typeahead, VisuallyHidden
```

另有 6 个已移植 hook/工具：`useToast`、`useTableSortable`、`useLocale`、
`getLocaleDirection`、`pixel`、`proportional`。

模板层**没有**新的设计系统组件。以下是局部辅助物：

1. `templates/shared/composables.ts`：`@syntrofic/core` 的 `package.json#exports` 未公开
   composables 子路径，根 `index.ts` 又只导出类型；因此 `useMediaQuery` 以**相对路径**
   直接复用 `packages/core/src/composables/useMediaQuery.ts`（不新增依赖、不改共享文件）。
2. `templates/shared/templateIcons.ts` 提供所需的 Vue SVG 组件。字形依据 [Astryx v0.7.17 导出](https://github.com/meta/astryx/tree/v0.7.17/packages/template-icons) 选自 [Heroicons v2.2.0](https://github.com/tailwindlabs/heroicons/tree/v2.2.0)，完整 MIT 许可为同目录的 `LICENSE.heroicons`。

---

## 7. 未移植能力 / 替代登记（汇总）

| # | 官方能力 | 状态 | 模板中的处置 | 影响 |
| --- | --- | --- | --- | --- |
| 1 | `@astryxdesign/template-icons` | 认证、设置、Contact Form、Table Page 和上述 Dashboard 字形按版本移植 | 通过现有 Icon 组件渲染 SVG；品牌 SVG 和明确导入 Lucide 的模板使用原有对应资源 | 其他模板的图标仍有近似项 |
| 2 | Recharts（折线图 / 迷你图 / 堆叠条） | Analytics Dashboard 使用模板内 SVG 和 CSS | 保留原数据、坐标轴、提示卡和图例（见 §5.4） | 图表布局和缩放规则由 Vue 版实现 |
| 6 | `useTableSortableState` 的 Vue 响应式行为 | hook 返回 getter 快照，排序后不重算 | 模板内 `shallowRef` + `computed` 排序 | 模板层 20 行辅助函数，表头控件仍用官方插件 |
| 7 | Resizable / 虚拟化 | core 未移植（Table 虚拟化另有 Wave 8 任务） | 不使用 | 19 行小表无需窗口化 |

> 这些替代都只发生在**模板层**，core 的组件契约与 parity 验收不受影响。

---

## 8. 本次为让 playground 可构建而修复的既有缺陷（需要 Lead 知晓）

调查发现 `apps/playground` 的 **baseline `vite build` 本来就是失败的**，与模板无关。
以下 3 处修复均超出「Templates」原定写入范围，但属于**阻塞验收的既有缺陷**，
已按 Lead 批准的最小修复处理，请勿回退：

1. **`apps/playground/vite.config.ts`：alias 顺序缺陷（已获 Lead 批准修改）**
   - 原写法：对象 alias 先 `'@syntrofic/core'`（→ `src/index.ts`）再 `'@syntrofic/core/'`（→ `src/`）。
     Vite 的 `normalizeAlias` 会把带尾斜杠的 key 归一化成同一个 `@syntrofic/core`，第一条永远命中，
     于是所有子路径都被改写成 `…/src/index.ts/<subpath>`：
     `@syntrofic/core/reset.css` → `…/src/index.ts/reset.css`（ENOTDIR），
     `globals.css` 的 `@import` 直接让构建失败。
   - 修法：alias 改为**精确匹配 regex**（`/^@syntrofic\/core$/`、`/^@syntrofic\/theme-neutral$/`），
     子路径交给 `packages/core/package.json#exports`（已有 `./*` → `components/*/index.ts`、
     `./theme`、`./i18n`、`./locales/*.generated`、CSS 入口）。**不要改回字符串前缀 alias。**
2. **3 个独立 CSS 文件里的 `//` 注释（非法 CSS）**：`Field/inputStyles.css`、
   `FieldStatus/entryAnimation.css`、`Table/table-selection-toolbar.css` 头部使用 JS 风格
   `//` 注释。开发期不报错，但生产构建的 lightningcss minify 直接抛
   `Invalid empty selector`，任何 import 了这些样式表的页面（即所有表单模板）都无法构建。
   已改成合法 `/* … */` 注释块（仅注释，样式声明零改动）。
3. **`Layer/Layer.vue` 的 CSS 注释里含 `*/`**：注释文本 `alignInline*/alignBlock*` 会提前闭合
   块注释，lightningcss 报 `Unexpected token Delim('*')`。已在 `*` 与 `/` 之间插空格（`alignInline* / alignBlock*`）。

---

## 9. 验收记录

执行环境：`export PATH=.tools/node/bin:$PATH`（见 AGENTS.md）。

### 9.1 构建（playground）

> 注：站点层扩展为官网复刻后，构建产物已按路由懒加载并新增站点 CSS/数据；
> 最新构建结果见 [website.md](website.md) §8（`vite build` ✅，无大 chunk 警告）。

```bash
cd apps/playground && ../../node_modules/.bin/vite build
```

结果：**通过**（无警告、无 500kB 大 chunk 警告）。产物摘要（5 个模板各自异步 chunk）：

```
dist/index.html                                            0.72 kB │ gzip:   0.36 kB
dist/assets/index-*.css                                   90.20 kB │ gzip:  13.77 kB  （reset + tokens + neutral theme 基座）
dist/assets/LayoutContent-*.css                           53.09 kB │ gzip:   3.97 kB
dist/assets/Table-*.css                                   39.05 kB │ gzip:   5.01 kB
dist/assets/Divider-*.css                                 29.61 kB │ gzip:   4.68 kB
dist/assets/index-*.js                                   145.58 kB │ gzip:  42.05 kB  （Vue + App chrome + i18n）
dist/assets/Divider-*.js                                 163.86 kB │ gzip:  52.11 kB  （共享组件 chunk）
dist/assets/SettingsTemplate-*.js                         40.81 kB │ gzip:  12.52 kB
dist/assets/Table-*.js                                    40.65 kB │ gzip:  13.82 kB
dist/assets/ContactFormTemplate-*.js                      28.88 kB │ gzip:   9.46 kB
dist/assets/TablePageTemplate-*.js                        24.56 kB │ gzip:   8.13 kB
dist/assets/DashboardTemplate-*.js                        20.03 kB │ gzip:   5.49 kB
dist/assets/LoginCardTemplate-*.js                         4.64 kB │ gzip:   1.94 kB
…（其余为 Figtree 的 8 份 woff2 字体与各模板/组件的 CSS·JS 共享 chunk）
✓ built in ~0.7s
```

开发服务器也已实测：`vite --port 5199` 启动后 `http://localhost:5199/`、
`/src/App.vue`、`/src/templates/table-page/TablePageTemplate.vue`、
`/src/globals.css` 均返回 200（模块 transform 正常，alias 修复在 dev 下同样生效）。

### 9.2 SSR 冒烟（模板层可渲染）

临时脚本用 Vite `ssrLoadModule` + `@vue/server-renderer` 逐文件渲染（不落入仓库）：

```
✅ /src/App.vue                          → 25,897 chars
✅ settings/SettingsTemplate.vue         → 19,810 chars
✅ contact-form/ContactFormTemplate.vue  → 25,279 chars
✅ table-page/TablePageTemplate.vue      → 56,836 chars（20 个 <tr>：1 表头 + 19 数据行）
✅ dashboard/DashboardTemplate.vue       → 72,773 chars（历史记录，早于图表移植）
✅ login-card/LoginCardTemplate.vue      →  8,425 chars
```

关键内容断言（SSR HTML 包含）：settings 的 `role="combobox"`（Typeahead）与三段表单标题；
contact-form 的 Token 胶囊、`role="radiogroup"`、提交按钮；table-page 的 19 行发票数据、
`aria-sort` 表头、Billing to MetadataList、合计三行；dashboard 的指标卡/Top 双表/Region+Role；
login-card 的品牌登录按钮与法律链接。

App 的 SSR 输出已确认主题/Provider 契约：`<div class="astryx-theme__root …"
data-astryx-theme="neutral" data-theme="light">` + `dir="ltr"` + 顶部 chrome 的
Template / Color mode / Language 三个控件均渲染。

### 9.3 组件测试

模板本身没有单测（playground 不在 vitest 工程内）。本次对 core 的 4 处修改**全部是 CSS 注释**：

```bash
vitest run packages/core/src/components/Field packages/core/src/components/FieldStatus packages/core/src/components/Layer
# → 4 files / 57 tests passed
node scripts/parity/parity-css.mjs Field FieldStatus TableSelectionToolbar Layer
# → 组件 3/3 无 ❌（Layer 另有已登记 n/a），注释改动未影响声明集合
vitest run packages/core/src/components/Table/Table.test.ts   # → 24 passed
```

全量 `vitest run`（最终验收时点）：**188 files / 2528 tests：1 failed | 2527 passed**。
唯一失败是并行 Wave 8 代理（`w8-touch`）正在改写的 `Lightbox.zoom.test.ts`（缩放行为）；
此前同一轮里 `Carousel/SnapPaging` 的 11+1 个失败也已由 `w8-snap` 修复。
即：**本任务新增失败 0**；本任务相关组件（Table/Field/FieldStatus/Layer/Toast/TextInput/
Typeahead/Select 族…）全部通过。

### 9.4 模板层手工检查清单

- [x] 5 个模板全部能从顶部 switcher 进入（异步 chunk 加载）
- [x] `Theme` + `theme-neutral`：`data-astryx-theme="neutral"`、light/dark 可切
- [x] i18n：en / zh-CN / fr-FR 切换后金额与计数格式变化
- [x] Toast：每个模板的 Demo 操作均通过 `ToastViewport` 弹出
- [x] 窄屏（settings）：侧栏折叠为 TabList（`useMediaQuery`）
- [x] 列表页：搜索 / 分段 / 分类三路收窄 + 排序 + 空态 + 过滤告警 + 合计随可见行重算
- [x] 无新增第三方依赖；未改根 `package.json` / `packages/core/src/index.ts` / `docs/04` / `docs/05`

---

## 10. 并行施工状态（验收时点）与遗留

- **Table 虚拟化（`w8-virtual`）**：开发期间 Table.vue 曾短暂引用未定义的 `bodySegments`
  （data 模式只渲染表头）。该 agent 在本次交付前已补齐（`bodySegments` computed + 24/24 测试绿），
  本次最终验收的 SSR 冒烟已确认发票表 19 行、dashboard 三张表 27 行全部渲染。
  若后续 Table 继续演进，只需重跑本节的两条验收命令（build + SSR 冒烟）。
- **Lightbox touch（`w8-touch`）**：最终全量测试里唯一的失败
  （`Lightbox.zoom.test.ts` 缩放行为）来自该并行任务的在途改动，不是本任务引入；
  `Carousel/SnapPaging`（`w8-snap`）在本次验收过程中已由该代理修复完成。
- 其余替代按 §7 登记，均为模板层可接受的等价替代；core 组件契约不受影响。
