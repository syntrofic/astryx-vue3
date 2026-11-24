const core = [
  ['form-wizard', '分步表单向导', 'SFormWizard', 'sage', '逐步填写组织资料和联系信息，确认团队设置。'],
  ['form-wizard-inline', '行内表单向导', 'SFormWizard', 'sage', '逐节填写并折叠已完成的表单，随时返回编辑。'],
  ['form-wizard-vertical', '纵向步骤向导', 'SFormWizard', 'blue', '在左侧显示步骤，右侧填写当前字段。'],
  ['form-wizard-dialog', '弹窗表单向导', 'SFormWizard', 'lilac', '在模态浮层里完成分步设置。'],
]
const gallery = [
  ['classic-gallery', '网格图集', 'SAssetGallery', 'blue', '筛选媒体并在查看器里逐张浏览。'],
  ['mixed-gallery', '混排图集', 'SAssetGallery', 'stone', '将不同宽高比的图片编排在同一组瀑布流中。'],
  ['side-gallery', '边栏图集', 'SAssetGallery', 'blue', '并排展示媒体与资料信息。'],
  ['gallery-hero', '图集首屏', 'SAssetGallery', 'lilac', '居中展示标题和操作入口，下方是一组图片。'],
  ['blank', '空白页面', 'SPageScaffold', 'stone', '从标题和可自由编排的正文开始。'],
  ['centered-hero', '居中首屏', 'SPageScaffold', 'sage', '将简短说明、两个入口和主图排在页面中轴。'],
]
const auth = [
  ['login', '简洁登录', 'SSignIn', 'stone', '用邮箱与密码登录并查看表单反馈。'],
  ['login-card', '卡片登录', 'SSignIn', 'sage', '提供密码表单、团队账号入口和开通说明。'],
  ['login-split', '双栏登录', 'SSignIn', 'blue', '在独立登录区与品牌图片区之间平衡空间。'],
  ['login-sso', '单点登录', 'SSignIn', 'lilac', '按邮箱域名进入身份提供方，或继续使用密码。'],
]
const identity = [
  ['settings', '连续设置', 'SSettingsWorkspace', 'stone', '在一页内查找并编辑多组设置。'],
  ['settings-dialog', '弹窗设置', 'SSettingsWorkspace', 'lilac', '在弹窗内搜索设置、预览配色和录制快捷键。'],
  ['settings-sidebar', '边栏设置', 'SSettingsWorkspace', 'blue', '通过固定分类切换设置面板并原位编辑。'],
]
const storeShowcase = [
  ['theme-showcase', '主题样本页', 'SBrandTheme', 'stone', '在商店、结账、聊天、营收和库存界面中查看主题。'],
]
const modelComparison = [
  ['table-comparison', '模型对照表', 'SComparisonMatrix', 'stone', '对照模型规格、定价、基准分数和可用性。'],
]
const operations = [
  ['dashboard', '网站分析仪表盘', 'SDashboard', 'stone', '查看实时访客、受众构成和页面事件。'],
  ['dashboard-alert-rail', '服务健康仪表盘', 'SDashboard', 'sage', '切换观察范围，查看指标走势与独立滚动的事件栏。'],
  ['dashboard-cohort-funnel', '漏斗与留存', 'SDashboard', 'blue', '查看阶段转化、流失比例和分组留存热图。'],
  ['dashboard-comparison', '周期对比仪表盘', 'SDashboard', 'stone', '在当前与上一周期之间比较数据，按时间与团队筛选。'],
  ['dashboard-composition', '资产构成仪表盘', 'SDashboard', 'sage', '用堆叠趋势和贡献排序查看资料来源。'],
  ['dashboard-progress', '排期与进度', 'SDashboard', 'lilac', '查看任务完成环、阶段排期、燃尽趋势和风险。'],
  ['dashboard-scorecard', '团队评分卡', 'SDashboard', 'blue', '读取关键指标、目标达成率和周期说明。'],
  ['incident-console', '事件处理控制台', 'SIncidentConsole', 'stone', '按状态和严重程度筛选事件，在详情栏或移动抽屉查看。'],
]
const productDetail = [
  ['product-detail', '产品详情', 'SAspectRatio', 'stone', '浏览陶艺商品照片，选择釉色、表面处理和数量。'],
]
const courseDetail = [
  ['course-detail', '课程详情', 'SSlider', 'stone', '查看课程、讲师和评价，按班期或每周进度安排学习。'],
]
const payment = [
  ['payment-form', '订单结账', 'SForm', 'stone', '填写联系、配送和账单资料，核对订单金额和礼品选项。'],
]
const offering = [
  ['work-item-detail', '事项详情', 'SWorkItemDetail', 'stone', '更新入门流程事项的状态、子任务、附件和讨论。'],
]
const filterTable = [
  ['table-filter', '工单筛选表格', 'SFilteredTable', 'stone', '组合字段条件，检索和选择现场服务工单。'],
]
const tables = [
  ['table', '成员表格', 'STable', 'stone', '搜索、排序与筛选成员，邀请用户或批量移除。'],
  ['table-page', '发票明细表', 'SFilteredTable', 'sage', '按费用种类和核算口径筛选，查看发票合计。'],
  ['table-grouped', '分组任务表', 'STable', 'blue', '按状态组织任务，折叠分组并查看或批量完成任务。'],
  ['table-collapsible', '可展开账户表', 'STable', 'lilac', '查看不同类型的账户，展开余额趋势和记录。'],
  ['table-tree', '文件树表', 'SDataGrid', 'sage', '搜索仓库文件，展开目录并查看所选文件的详情。'],
  ['table-inbox', '支持收件箱', 'SResizable', 'blue', '筛选会话，阅读并回复支持消息。'],
]
const reference = [
  ['documentation', '文档导航', 'SClickableCard', 'stone', '从导航卡片进入设计、接入和主题文档。'],
  ['documentation-design', '组件设计文档', 'SFloatingToc', 'sage', '在同一页阅读准则、体验控件和查看参数。'],
  ['documentation-technical', '组件接入教程', 'SFloatingToc', 'blue', '按步骤安装、导入样式并完成首次渲染。'],
]
const workspace = [
  ['editor', '页面编辑器', 'SRichTextEditor', 'lilac', '添加内容块、编辑属性、排序和预览。'],
  ['file-explorer', '资料浏览器', 'SMetadataList', 'sage', '逐级浏览目录，在分栏和网格中查看文件与属性。'],
  ['ide', '开发工作台', 'SCodeEditor', 'stone', '在可折叠、可调大小的区域中查看源文件、输出与属性。'],
]
const contact = [
  ['contact-form', '联系表单', 'SForm', 'stone', '填写联系信息、选择咨询主题并提交演示记录。'],
  ['form-two-column', '双栏需求表单', 'SForm', 'blue', '填写接入需求并同时查看准备资料和指引。'],
]
const library = [
  ['library', '资料库', 'SGrid', 'sage', '用关键词和分类查找设计资料与可运行示例。'],
  ['product-gallery', '产品陈列', 'SClickableCard', 'lilac', '从带主图、介绍和价格的卡片中选择产品。'],
]
const collections = [
  ['checkout-wizard', '分步结账', 'SFormWizard', 'sage', '确认购物车、配送和演示付款，随选择核对订单摘要。'],
]
const communication = [
  ['ai-chat', '助手对话', 'SChatConversation', 'sage', '查看流式回复、工具结果和生成的文档。'],
  ['ai-chat-landing', '助手起始页', 'SChatConversation', 'lilac', '选择示例提问或输入消息，开始一段演示对话。'],
  ['messaging-shell', '团队消息', 'SChatConversation', 'blue', '在频道与直接消息之间切换，并在讨论串回复。'],
  ['shell-nav', '双向工作区导航', 'SAppLayout', 'stone', '顶部菜单、命令搜索与可调宽度的导航栏。'],
  ['shell-side-nav', '侧栏工作区导航', 'SSidebar', 'sage', '搜索、折叠和调整分组导航栏。'],
  ['shell-top-nav', '顶部工作区导航', 'SNavbar', 'blue', '通过顶部导航的展开菜单浏览工作台和文档。'],
]
const records = [
  ['canvas-editor', '画板编辑器', 'SCanvasEditor', 'lilac', '切换画板、拖动图层，调整坐标、尺寸和透明度。'],
  ['detail-page', '订单详情', 'STimeline', 'sage', '查看订单商品、费用与交付时间线，更新收货状态。'],
  ['kanban-board', '任务看板', 'SKanban', 'stone', '添加事项，使用拖拽或键盘移动处理状态。'],
]

export const standardTemplates = [
  ['wizard-template', core], ['gallery-template', gallery], ['auth-template', auth], ['settings-template', identity], ['store-showcase-template', storeShowcase], ['comparison-template', modelComparison], ['operations-template', operations], ['offering-template', offering], ['product-detail-template', productDetail], ['course-detail-template', courseDetail], ['payment-form-template', payment], ['table-template', tables], ['table-filter-template', filterTable],
  ['reference-template', reference], ['workspace-template', workspace], ['checkout-wizard-template', collections], ['library-template', library], ['contact-template', contact], ['communication-template', communication],
  ['records-template', records],
].flatMap(([island, entries]) => entries.map(([id, name, component, tone, description]) => ({
  id, name, component, tone, description, kind: '标准设计', standard: true, island,
})))

