import {defineAsyncComponent, type Component} from 'vue';

interface PortedTemplate {
  label: string;
  component: Component;
  loadSource: () => Promise<string>;
  sourcePath: string;
  image?: string;
}

const components = import.meta.glob<Component>('../../templates/*/*.vue', {import: 'default'});
const sources = import.meta.glob<string>('../../templates/*/*.vue', {query: '?raw', import: 'default'});

function portedTemplate(label: string, file: string, image?: string): PortedTemplate {
  const path = `../../templates/${file}`;
  const loadComponent = components[path];
  const loadSource = sources[path];
  if (!loadComponent || !loadSource) throw new Error(`Missing Vue template entry ${path}`);
  return {label, component: defineAsyncComponent(loadComponent), loadSource, sourcePath: `apps/playground/src/templates/${file}`, image};
}

export const PORTED_TEMPLATES: Readonly<Partial<Record<string, PortedTemplate>>> = {
  settings: portedTemplate('Settings', 'settings/SettingsTemplate.vue', '/website/templates/settings.png'),
  'contact-form': portedTemplate('Contact form', 'contact-form/ContactFormTemplate.vue', '/website/templates/contact-form.png'),
  'table-page': portedTemplate('Invoice table', 'table-page/TablePageTemplate.vue', '/website/templates/table-page.png'),
  table: portedTemplate('Simple Table', 'table/SimpleTableTemplate.vue'),
  'table-grouped': portedTemplate('Grouped Table', 'table-grouped/TableGroupedTemplate.vue'),
  'table-tree': portedTemplate('Tree Table', 'table-tree/TableTreeTemplate.vue'),
  'table-collapsible': portedTemplate('Collapsible Table', 'table-collapsible/TableCollapsibleTemplate.vue'),
  'table-comparison': portedTemplate('Comparison Table', 'table-comparison/TableComparisonTemplate.vue'),
  'table-inbox': portedTemplate('Inbox Table', 'table-inbox/TableInboxTemplate.vue'),
  'table-filter': portedTemplate('Filterable Table', 'table-filter/TableFilterTemplate.vue'),
  dashboard: portedTemplate('Dashboard', 'dashboard/DashboardTemplate.vue', '/website/templates/dashboard.png'),
  'dashboard-scorecard': portedTemplate('Executive Summary Dashboard', 'dashboard-scorecard/DashboardScorecardTemplate.vue'),
  'dashboard-progress': portedTemplate('Project Status Dashboard', 'dashboard-progress/DashboardProgressTemplate.vue'),
  'dashboard-alert-rail': portedTemplate('Service Monitoring Dashboard', 'dashboard-alert-rail/DashboardAlertRailTemplate.vue'),
  'dashboard-composition': portedTemplate('Portfolio Dashboard', 'dashboard-composition/DashboardCompositionTemplate.vue'),
  'dashboard-comparison': portedTemplate('Data Dashboard', 'dashboard-comparison/DashboardComparisonTemplate.vue'),
  'dashboard-cohort-funnel': portedTemplate('Funnel & Cohort Dashboard', 'dashboard-cohort-funnel/DashboardCohortFunnelTemplate.vue'),
  documentation: portedTemplate('Documentation Catalog', 'documentation/DocumentationTemplate.vue'),
  'documentation-design': portedTemplate('Documentation Design', 'documentation-design/DocumentationDesignTemplate.vue'),
  'documentation-technical': portedTemplate('Documentation Technical', 'documentation-technical/DocumentationTechnicalTemplate.vue'),
  library: portedTemplate('Card Grid', 'library/LibraryTemplate.vue'),
  'course-detail': portedTemplate('Course Detail', 'course-detail/CourseDetailTemplate.vue'),
  'ai-chat': portedTemplate('AI Chat Conversation', 'ai-chat/AIChatConversationTemplate.vue'),
  'canvas-editor': portedTemplate('Canvas Editor', 'canvas-editor/CanvasEditorTemplate.vue'),
  'incident-console': portedTemplate('Incident Console', 'incident-console/IncidentConsoleTemplate.vue'),
  'kanban-board': portedTemplate('Kanban Board', 'kanban-board/KanbanBoardTemplate.vue'),
  'messaging-shell': portedTemplate('Messaging Shell', 'messaging-shell/MessagingShellTemplate.vue'),
  'ai-chat-landing': portedTemplate('AI Chat Landing', 'ai-chat-landing/AIChatLandingTemplate.vue'),
  'login-card': portedTemplate('Login card', 'login-card/LoginCardTemplate.vue', '/website/templates/login-card.png'),
  login: portedTemplate('Basic login', 'login/LoginTemplate.vue'),
  'login-split': portedTemplate('Login split', 'login-split/LoginSplitTemplate.vue'),
  'login-sso': portedTemplate('Login SSO', 'login-sso/LoginSSOTemplate.vue'),
  'settings-dialog': portedTemplate('Settings dialog', 'settings-dialog/SettingsDialogTemplate.vue'),
  'settings-sidebar': portedTemplate('Settings panels', 'settings-sidebar/SettingsSidebarTemplate.vue'),
  blank: portedTemplate('Blank', 'blank/BlankTemplate.vue'),
  'centered-hero': portedTemplate('Centered hero', 'centered-hero/CenteredHeroTemplate.vue'),
  'shell-nav': portedTemplate('Shell Nav', 'shell-nav/ShellNavTemplate.vue'),
  'shell-side-nav': portedTemplate('Side Nav', 'shell-side-nav/ShellSideNavTemplate.vue'),
  'shell-top-nav': portedTemplate('Top Nav', 'shell-top-nav/ShellTopNavTemplate.vue'),
  'gallery-hero': portedTemplate('Gallery Hero', 'gallery-hero/GalleryHeroTemplate.vue'),
  'classic-gallery': portedTemplate('Classic Gallery', 'classic-gallery/ClassicGalleryTemplate.vue'),
  'side-gallery': portedTemplate('Side Gallery', 'side-gallery/SideGalleryTemplate.vue'),
  'mixed-gallery': portedTemplate('Mixed Gallery', 'mixed-gallery/MixedGalleryTemplate.vue'),
  'form-two-column': portedTemplate('Two-column Form', 'form-two-column/FormTwoColumnTemplate.vue'),
  'form-wizard-inline': portedTemplate('Inline Wizard', 'form-wizard-inline/FormWizardInlineTemplate.vue'),
  'form-wizard-vertical': portedTemplate('Vertical Wizard', 'form-wizard-vertical/FormWizardVerticalTemplate.vue'),
  'form-wizard-dialog': portedTemplate('Dialog Wizard', 'form-wizard-dialog/FormWizardDialogTemplate.vue'),
  'form-wizard': portedTemplate('Form Wizard', 'form-wizard/FormWizardTemplate.vue'),
  'payment-form': portedTemplate('Checkout Form', 'payment-form/PaymentFormTemplate.vue'),
  'checkout-wizard': portedTemplate('Checkout Wizard', 'checkout-wizard/CheckoutWizardTemplate.vue'),
  'product-gallery': portedTemplate('Product Gallery', 'product-gallery/ProductGalleryTemplate.vue'),
  'product-detail': portedTemplate('Product Detail', 'product-detail/ProductDetailTemplate.vue'),
  'detail-page': portedTemplate('Order Detail', 'detail-page/DetailPageTemplate.vue'),
  'work-item-detail': portedTemplate('Work Item Detail', 'work-item-detail/WorkItemDetailTemplate.vue'),
  'file-explorer': portedTemplate('File Explorer', 'file-explorer/FileExplorerTemplate.vue'),
  'ide': portedTemplate('IDE', 'ide/IDETemplate.vue'),
  'editor': portedTemplate('Page Editor', 'editor/EditorTemplate.vue'),
  'theme-showcase': portedTemplate('Theme Showcase', 'theme-showcase/ThemeShowcaseTemplate.vue'),
};

export const PLAYGROUND_PATH = '/playground';
export const templatePath = (id: string) => `${PLAYGROUND_PATH}/${id}`;

export function getPortedTemplate(id: string | undefined): PortedTemplate | undefined {
  return id && Object.hasOwn(PORTED_TEMPLATES, id) ? PORTED_TEMPLATES[id] : undefined;
}
