/**
 * 生成文件（勿手改）：官方页面模板清单，供官网 Templates 页使用。
 * 数据来源：@astryxdesign/cli@0.7.17 assets/templates/pages/<id>/template.doc.mjs。
 * 模板数：58。
 * 重新生成：node scripts/gen-website-data.mjs
 */
export interface TemplateEntry {
  id: string;
  name: string;
  displayName: string;
  description: string;
  category: string;
  keywords: string[];
  isReady: boolean;
}
export const TEMPLATES: TemplateEntry[] = [
  {
    "id": "ai-chat",
    "name": "AI Chat Conversation",
    "displayName": "AI Chat Conversation",
    "description": "Transcript of alternating turns carrying mixed rich content inline (markdown, code blocks, collapsible tool-call output) beside a resizable artifact panel that holds generated output while the stream keeps scrolling.",
    "category": "AI Chat - Conversation",
    "keywords": [
      "chat",
      "conversation",
      "assistant",
      "messages",
      "copilot",
      "thread",
      "agent",
      "session",
      "composer",
      "questions",
      "answers",
      "trace",
      "prompt"
    ],
    "isReady": true
  },
  {
    "id": "ai-chat-landing",
    "name": "AI Chat Landing",
    "displayName": "AI Chat Landing",
    "description": "Zero-state entry surface centered on a single composer with suggestion chips instead of history, sized for the moment before any content exists. The empty counterpart to a transcript.",
    "category": "AI Chat - Landing",
    "keywords": [
      "chat",
      "conversation",
      "assistant",
      "prompt",
      "messages",
      "launcher",
      "greeting",
      "suggestions",
      "composer"
    ],
    "isReady": true
  },
  {
    "id": "dashboard",
    "name": "Analytics Dashboard",
    "displayName": "Analytics Dashboard",
    "description": "Three-band analytics: a row of headline tiles, then charts, then supporting tables, all re-reading from one global filter bar. Breadth over depth, a summary surface rather than a drill-down.",
    "category": "Dashboard - Analytics",
    "keywords": [
      "dashboard",
      "overview",
      "metrics",
      "stats",
      "analytics",
      "reporting",
      "insights",
      "kpi",
      "tiles",
      "widgets",
      "charts",
      "breakdowns",
      "forecasts"
    ],
    "isReady": true
  },
  {
    "id": "login",
    "name": "Basic Login",
    "displayName": "Basic Login",
    "description": "Minimal centered credential form on a plain ground: two fields and a submit, nothing competing for attention. The least-chrome entry surface.",
    "category": "Login - Basic",
    "keywords": [
      "login",
      "sign in",
      "signin",
      "authentication",
      "credentials",
      "account",
      "access"
    ],
    "isReady": true
  },
  {
    "id": "blank",
    "name": "Blank",
    "displayName": "Blank",
    "description": "Bare scaffold: one heading slot, one empty content region, no navigation and no chrome. The starting point when every other layout imposes more structure than wanted.",
    "category": "Shell - Blank",
    "keywords": [
      "blank",
      "empty",
      "stub",
      "placeholder",
      "minimal",
      "scaffold"
    ],
    "isReady": true
  },
  {
    "id": "canvas-editor",
    "name": "Canvas Editor",
    "displayName": "Canvas Editor",
    "description": "Layered artboard workspace: document tabs over a layer rail, a fixed-size frame you zoom on a muted backdrop, and an inspector of position, type, and filter fields that retargets to the selected layer. Objects hold a coordinate rather than reflowing, so moving one never moves another.",
    "category": "Tools - Canvas Editor",
    "keywords": [
      "design",
      "tool",
      "artboard",
      "poster",
      "graphic",
      "image",
      "slide",
      "editor"
    ],
    "isReady": true
  },
  {
    "id": "library",
    "name": "Card Grid",
    "displayName": "Card Grid",
    "description": "Searchable, browsable card grid with filter tabs and a real empty state: uniform tiles organized by topic, narrowing in place, with no detail surface behind them.",
    "category": "Content - Card Grid",
    "keywords": [
      "catalog",
      "index",
      "directory",
      "library",
      "browse",
      "gallery",
      "entries",
      "hub",
      "landing",
      "feed",
      "tags",
      "previews",
      "collection",
      "categories"
    ],
    "isReady": true
  },
  {
    "id": "centered-hero",
    "name": "Centered Hero",
    "displayName": "Centered Hero",
    "description": "Symmetrical centered stack (headline, short blurb, paired call-to-action buttons) resting on one wide full-bleed picture, with nothing on either flank competing.",
    "category": "Gallery - Hero",
    "keywords": [
      "hero",
      "banner",
      "splash",
      "landing",
      "image",
      "marketing",
      "masthead"
    ],
    "isReady": true
  },
  {
    "id": "payment-form",
    "name": "Checkout Form",
    "displayName": "Checkout Form",
    "description": "Long sectioned form running beside a summary that stays visible while the fields scroll and recalculates as they change, ending on a terminal confirm of the total. Sections run contact, address, delivery choice, then card details.",
    "category": "Form - Checkout",
    "keywords": [
      "checkout",
      "payment",
      "billing",
      "cart",
      "buyer",
      "purchase"
    ],
    "isReady": true
  },
  {
    "id": "checkout-wizard",
    "name": "Checkout Wizard",
    "displayName": "Checkout Wizard",
    "description": "Multi-step checkout, cart, order, and payment wizard with a running summary that recalculates as answers change. It adapts to its host width, renders the summary first on narrow surfaces, validates every forward path, and completes locally without sending payment.",
    "category": "Form - Checkout",
    "keywords": [
      "checkout",
      "cart",
      "order",
      "payment"
    ],
    "isReady": true
  },
  {
    "id": "classic-gallery",
    "name": "Classic Gallery",
    "displayName": "Classic Gallery",
    "description": "Uniform grid of equal-ratio media tiles under a centered intro, with filter tabs that narrow the set in place. Regular rhythm, unlike the variable-height masonry variant.",
    "category": "Gallery - Basic",
    "keywords": [
      "gallery",
      "photos",
      "images",
      "pictures",
      "portfolio",
      "index"
    ],
    "isReady": true
  },
  {
    "id": "table-collapsible",
    "name": "Collapsible Table",
    "displayName": "Collapsible Table",
    "description": "Several tables on one page, each in a collapsible card with its own columns — for groups that do not share a schema, where one table would stand full of empty cells. One time range drives them all, and rows expand into a history chart. Accounts, integrations, sections, sort, expand, or collapse.",
    "category": "Table - Grouped",
    "keywords": [],
    "isReady": true
  },
  {
    "id": "table-comparison",
    "name": "Comparison Table",
    "displayName": "Comparison Table",
    "description": "Transposed matrix that puts candidates in the columns and criteria in grouped rows, with a pinned label column that survives horizontal scroll, columns you can swap or add, and best-in-row marks you can toggle. Compare, comparison, matrix, spec sheet, feature grid, pricing table, benchmark, frozen column, sticky column, or side-by-side.",
    "category": "Table - Comparison",
    "keywords": [],
    "isReady": true
  },
  {
    "id": "contact-form",
    "name": "Contact Form",
    "displayName": "Contact Form",
    "description": "Flat single-column form mixing control types (text, pill toggles, dropdowns, long free-text) landing on one full-width submit. No steps, no branching, no summary rail.",
    "category": "Form - Basic",
    "keywords": [
      "contact",
      "lead capture",
      "enquiry",
      "survey",
      "intake",
      "form",
      "questionnaire",
      "feedback",
      "request",
      "submission",
      "entry",
      "fields",
      "upload"
    ],
    "isReady": true
  },
  {
    "id": "course-detail",
    "name": "Course Detail",
    "displayName": "Course Detail",
    "description": "Long-form sales page for a single offering, in two columns — read the pitch, then enroll from a sticky rail. The main column holds a preview poster with a fact row, an about block with skill chips, a module syllabus whose sections collapse module by module, an instructor card, reviews with a scored-aspects panel, and a FAQ; the rail holds the price, a self-paced or cohort start picker, and a weekly-pace slider that computes a finish date. The shape for any offering with a curriculum and a purchase panel — a course, class, masterclass, bootcamp, workshop, or training.",
    "category": "Content - Course Detail",
    "keywords": [
      "course",
      "class",
      "lesson",
      "curriculum",
      "syllabus",
      "e-learning",
      "enroll",
      "cohort",
      "masterclass",
      "bootcamp",
      "training",
      "education"
    ],
    "isReady": true
  },
  {
    "id": "dashboard-comparison",
    "name": "Data Dashboard",
    "displayName": "Data Dashboard",
    "description": "Comparison-heavy analytics behind a persistent filter bar: tiles that each carry an inline sparkline and several period-over-period deltas, then segmented breakdowns underneath. Every number is shown against another number.",
    "category": "Dashboard - Comparison",
    "keywords": [
      "dashboard",
      "metrics",
      "stats",
      "analytics",
      "trends",
      "reporting"
    ],
    "isReady": true
  },
  {
    "id": "form-wizard-dialog",
    "name": "Dialog Wizard",
    "displayName": "Dialog Wizard",
    "description": "Step through a short flow in a dialog, overlay, or popup launched from the page underneath, which stays where it was. Compact step markers and a pinned action row inside a constrained width, rather than the full page a wizard usually gets. Best for two to four short steps — setup, invite, schedule, onboarding — where losing the context underneath would cost more than the flow is worth.",
    "category": "Form - Wizard Dialog",
    "keywords": [
      "setup",
      "invite",
      "schedule",
      "onboarding"
    ],
    "isReady": true
  },
  {
    "id": "documentation",
    "name": "Documentation Catalog",
    "displayName": "Documentation Catalog",
    "description": "Reference landing that is pure wayfinding: a banner above a grid of category cards linking into sections, with no article content on the surface itself.",
    "category": "Content - Documentation Catalog",
    "keywords": [
      "documentation",
      "docs",
      "guide",
      "handbook",
      "reference",
      "api",
      "index",
      "docs home",
      "component catalog"
    ],
    "isReady": true
  },
  {
    "id": "documentation-design",
    "name": "Documentation Design",
    "displayName": "Documentation Design",
    "description": "Reference article alternating prose with live rendered examples: an interactive preview, a property table, paired do and don't comparisons, and copyable code blocks.",
    "category": "Content - Documentation Design",
    "keywords": [
      "documentation",
      "docs",
      "guide",
      "reference",
      "usage",
      "api",
      "entry",
      "component documentation",
      "usage guidelines",
      "best practices",
      "examples",
      "table of contents"
    ],
    "isReady": true
  },
  {
    "id": "documentation-technical",
    "name": "Documentation Technical",
    "displayName": "Documentation Technical",
    "description": "Reference article ordered as sequential numbered steps with code at each stage, plus callout cards for prerequisites and onward links. A linear walkthrough rather than a browsable reference.",
    "category": "Content - Documentation Technical",
    "keywords": [
      "getting started",
      "install",
      "setup",
      "tutorial",
      "quickstart",
      "onboarding",
      "guide",
      "documentation",
      "article",
      "walkthrough",
      "developer guide",
      "table of contents"
    ],
    "isReady": true
  },
  {
    "id": "dashboard-scorecard",
    "name": "Executive Summary Dashboard",
    "displayName": "Executive Summary Dashboard",
    "description": "Report-shaped analytics with a prose rail beside the charts: a scorecard of headline numbers with period deltas and status coloring, goal-attainment bars, a trend grid, and a written commentary column that folds beneath the content when narrow.",
    "category": "Dashboard - Scorecard",
    "keywords": [
      "executive summary",
      "business review",
      "readout",
      "reporting"
    ],
    "isReady": true
  },
  {
    "id": "file-explorer",
    "name": "File Explorer",
    "displayName": "File Explorer",
    "description": "Hierarchical browser that drills through nested levels as adjacent columns rather than replacing the list each time, with breadcrumb history, switchable list and grid density, and a metadata pane for the selected node.",
    "category": "Tools - File Explorer",
    "keywords": [
      "files",
      "folders",
      "directory",
      "tree",
      "finder",
      "navigator"
    ],
    "isReady": true
  },
  {
    "id": "table-filter",
    "name": "Filterable Table",
    "displayName": "Filterable Table",
    "description": "Flat row collection built around progressive filtering: a token bar that escalates into full query syntax, saved views that persist a filter set, column and grouping options, and a resizable detail pane.",
    "category": "Table - Filtering",
    "keywords": [
      "table",
      "list",
      "rows",
      "records",
      "grid",
      "search",
      "filtered",
      "dataset",
      "searchable",
      "filters",
      "advanced",
      "results",
      "explorer",
      "bulk",
      "actions",
      "badges",
      "detail",
      "drawer"
    ],
    "isReady": true
  },
  {
    "id": "form-wizard",
    "name": "Form Wizard",
    "displayName": "Form Wizard",
    "description": "Linear multi-step form that moves through one panel at a time, with a horizontal progress track pinned above rather than running down a rail, so every step keeps the full content width for its fields. Only the current step renders, unlike an accordion where each section expands into one long scrolling form. Each advance is validated, and a step left broken stays flagged to jump back to.",
    "category": "Form - Wizard",
    "keywords": [
      "wizard",
      "stepper",
      "multi-step",
      "onboarding",
      "setup",
      "signup",
      "guided",
      "flow",
      "step-by-step",
      "workflow",
      "review",
      "step",
      "request"
    ],
    "isReady": true
  },
  {
    "id": "dashboard-cohort-funnel",
    "name": "Funnel & Cohort Dashboard",
    "displayName": "Funnel & Cohort Dashboard",
    "description": "Analytics for sequence and retention questions, pairing two shapes a plain dashboard cannot hold: a staged funnel where each step reads as drop-off against the one before, and a two-axis cohort matrix rendered as a heatmap.",
    "category": "Dashboard - Funnel & Cohort",
    "keywords": [
      "conversion",
      "drop-off",
      "activation",
      "churn",
      "retention",
      "reporting",
      "stages",
      "segments"
    ],
    "isReady": true
  },
  {
    "id": "gallery-hero",
    "name": "Gallery Hero",
    "displayName": "Gallery Hero",
    "description": "Centered stack (headline, short blurb, call-to-action buttons) resolving into a multi-image photo grid rather than one wide full-bleed picture, so the imagery reads as a set.",
    "category": "Gallery - Hero",
    "keywords": [
      "hero",
      "banner",
      "splash",
      "landing",
      "image",
      "masthead",
      "gallery",
      "intro"
    ],
    "isReady": true
  },
  {
    "id": "table-grouped",
    "name": "Grouped Table",
    "displayName": "Grouped Table",
    "description": "Row collection bundled into collapsible sections with per-group counts, so a long list reads as a handful of blocks that expand and collapse. Query filtering and a resizable inspector for the selected row.",
    "category": "Table - Grouped",
    "keywords": [
      "table",
      "list",
      "rows",
      "records",
      "grid",
      "grouped",
      "dataset",
      "to-do list",
      "todo",
      "priorities",
      "completed",
      "items",
      "checkboxes"
    ],
    "isReady": true
  },
  {
    "id": "ide",
    "name": "IDE",
    "displayName": "IDE",
    "description": "Dense multi-pane workspace of resizable, collapsible regions: a hierarchy tree on one flank, a single read-only code pane in the middle, a docked drawer along the bottom, an inspector opposite. Drag a divider to resize or collapse any of them.",
    "category": "Tools - IDE",
    "keywords": [
      "editor",
      "ide",
      "workbench",
      "terminal",
      "development environment"
    ],
    "isReady": true
  },
  {
    "id": "table-inbox",
    "name": "Inbox Table",
    "displayName": "Inbox Table",
    "description": "Two-pane message queue: the table indexes a reading pane rather than being the destination, with a divider you drag to resize. Rows stack when the table narrows, not the window; threads read as collapsible messages; replying opens a composer that leaves the list live.",
    "category": "Table - Split Pane",
    "keywords": [
      "inbox",
      "mail",
      "email",
      "conversations",
      "thread",
      "triage",
      "reading pane",
      "split pane",
      "resize",
      "collapse",
      "compose",
      "notifications",
      "review queue",
      "approvals",
      "decisions"
    ],
    "isReady": true
  },
  {
    "id": "incident-console",
    "name": "Incident Console",
    "displayName": "Incident Console",
    "description": "Dense row queue with an inspector: severity-coded rows grouped by status, a search filter bar, a segmented status control, and a resizable detail pane for the selected row that opens as a bottom sheet on a phone. Rows, not cards, sized for scanning volume.",
    "category": "Tools - Incident Console",
    "keywords": [
      "incident",
      "alert",
      "on-call",
      "outage",
      "ticket",
      "triage console"
    ],
    "isReady": true
  },
  {
    "id": "form-wizard-inline",
    "name": "Inline Wizard",
    "displayName": "Inline Wizard",
    "description": "Accordion wizard stacking every step in one column: the active step expands in place while finished ones collapse to a single line carrying their result and a way back in. Steps that run themselves expand into a nested stepper that ticks check by check and halts the column where one fails. Best when later steps depend on what earlier ones decided.",
    "category": "Form - Wizard Inline",
    "keywords": [],
    "isReady": true
  },
  {
    "id": "kanban-board",
    "name": "Kanban Board",
    "displayName": "Kanban Board",
    "description": "Horizontal lanes of draggable cards where the column itself is the status, so drag and drop between lanes is the state change. Fixed columns, variable-height cards.",
    "category": "Tools - Kanban Board",
    "keywords": [
      "kanban",
      "board",
      "sprint",
      "tasks",
      "pipeline"
    ],
    "isReady": true
  },
  {
    "id": "login-card",
    "name": "Login Card",
    "displayName": "Login Card",
    "description": "Credential form inside an elevated centered card, third-party provider buttons separated from the fields by a divider, secondary sign-up and legal links beneath.",
    "category": "Login - Card",
    "keywords": [
      "login",
      "sign in",
      "signin",
      "authentication",
      "credentials",
      "social",
      "account",
      "access"
    ],
    "isReady": true
  },
  {
    "id": "login-split",
    "name": "Login Split",
    "displayName": "Login Split",
    "description": "Credential form filling one half of a two-pane split, full-bleed media holding the other. Same fields as the card variant, but the layout carries brand imagery.",
    "category": "Login - Split",
    "keywords": [
      "login",
      "sign in",
      "signin",
      "authentication",
      "credentials",
      "account",
      "access"
    ],
    "isReady": true
  },
  {
    "id": "login-sso",
    "name": "Login SSO",
    "displayName": "Login SSO",
    "description": "Progressive credential flow that branches on input: the email domain resolves an identity provider and redirects, with a password path as fallback. Two-stage rather than one form.",
    "category": "Login - SSO",
    "keywords": [
      "single sign-on",
      "sso",
      "saml",
      "enterprise",
      "login",
      "directory",
      "corporate",
      "authentication"
    ],
    "isReady": true
  },
  {
    "id": "messaging-shell",
    "name": "Messaging Shell",
    "displayName": "Messaging Shell",
    "description": "Team messaging app frame: side navigation of channels and direct messages with presence and unread counts, a message stream with a composer, and a thread panel that opens from a message's replies. Dense rows, zero cards.",
    "category": "Shell - Messaging",
    "keywords": [
      "team messaging",
      "chat",
      "channels",
      "threads",
      "direct message",
      "conversation workspace"
    ],
    "isReady": false
  },
  {
    "id": "mixed-gallery",
    "name": "Mixed Gallery",
    "displayName": "Mixed Gallery",
    "description": "Masonry grid of variable-height tiles that pack against each other instead of cropping to a shared ratio, captioned per tile. Irregular rhythm, unlike the uniform gallery.",
    "category": "Gallery - Mixed",
    "keywords": [
      "photos",
      "images",
      "pictures",
      "portfolio",
      "masonry",
      "media",
      "wall"
    ],
    "isReady": true
  },
  {
    "id": "detail-page",
    "name": "Order Detail",
    "displayName": "Order Detail",
    "description": "Single-record detail in two columns: a summary header with status and actions, a repeating line-item list, a totals block that sums it, and a chronological activity timeline in the rail. The shape for any record holding children plus a history: a customer order with shipping, an invoice, a transaction, or a job.",
    "category": "Content - Order Detail",
    "keywords": [
      "order",
      "invoice",
      "transaction",
      "job",
      "record",
      "detail",
      "summary",
      "header",
      "detail view",
      "record view",
      "fulfillment",
      "billing"
    ],
    "isReady": true
  },
  {
    "id": "editor",
    "name": "Page Editor",
    "displayName": "Page Editor",
    "description": "Two-pane authoring workspace: a side panel with Blocks and Properties tabs beside a live canvas. Add blocks from the Blocks tab, select one to edit it in Properties and see it render immediately, and reorder blocks with move up and move down.",
    "category": "Tools - Page Editor",
    "keywords": [
      "builder",
      "composer",
      "wysiwyg",
      "editor"
    ],
    "isReady": true
  },
  {
    "id": "dashboard-composition",
    "name": "Portfolio Dashboard",
    "displayName": "Portfolio Dashboard",
    "description": "Analytics for a value-over-time question: balance and change tiles above a stacked area chart of composition through time, closing on a ranked table of the largest contributors.",
    "category": "Dashboard - Portfolio",
    "keywords": [
      "portfolio",
      "holdings",
      "positions",
      "returns",
      "allocation",
      "investments",
      "performance",
      "reporting"
    ],
    "isReady": true
  },
  {
    "id": "product-detail",
    "name": "Product Detail",
    "displayName": "Product Detail",
    "description": "Single-item detail pairing a media gallery with a selection column: variant swatches, a quantity stepper, primary and secondary commit actions, and collapsible specification sections below.",
    "category": "Content - Product Detail",
    "keywords": [
      "product",
      "listing",
      "item",
      "catalog",
      "entry",
      "storefront",
      "detail"
    ],
    "isReady": true
  },
  {
    "id": "product-gallery",
    "name": "Product Gallery",
    "displayName": "Product Gallery",
    "description": "Uniform card grid where every tile carries media, title, supporting line, and a price. Browse-to-select only, with no filtering and no detail surface.",
    "category": "Gallery - Product",
    "keywords": [
      "products",
      "catalog",
      "storefront",
      "shop",
      "listings",
      "ecommerce",
      "grid"
    ],
    "isReady": true
  },
  {
    "id": "dashboard-progress",
    "name": "Project Status Dashboard",
    "displayName": "Project Status Dashboard",
    "description": "Status analytics mixing progress and time-axis shapes: a completion donut, a horizontal timeline of dated bars against a today marker, a per-owner table with progress and status, an at-risk list, and a burndown.",
    "category": "Dashboard - Project Status",
    "keywords": [
      "project",
      "program",
      "milestone",
      "roadmap",
      "launch",
      "delivery",
      "status",
      "workstreams",
      "milestones",
      "gates",
      "blockers",
      "gantt",
      "rollout",
      "release",
      "planning",
      "readiness",
      "tracker"
    ],
    "isReady": true
  },
  {
    "id": "table-page",
    "name": "Searchable Table",
    "displayName": "Searchable Table",
    "description": "Flat table of uniform rows under a block of record-level facts, narrowed three ways at once — a full-text search box, a scope toggle, and per-column popovers — with sortable and filterable columns, per-row hover detail, and totals derived from the visible rows that flag themselves as partial while a filter is on. The shape for one homogeneous list, not nested rows or groups with their own columns.",
    "category": "Table - Basic",
    "keywords": [
      "search",
      "filter",
      "sort",
      "table",
      "flat",
      "rows",
      "records",
      "dataset",
      "totals",
      "roster",
      "inventory",
      "assets",
      "registry",
      "lookup",
      "report",
      "numeric",
      "columns",
      "pagination"
    ],
    "isReady": true
  },
  {
    "id": "dashboard-alert-rail",
    "name": "Service Monitoring Dashboard",
    "displayName": "Service Monitoring Dashboard",
    "description": "Always-on analytics with a triage rail: status-colored tiles with sparklines, multi-series time charts over a switchable window, and an independently scrolling alert column that folds into the content when narrow.",
    "category": "Dashboard - Monitoring",
    "keywords": [
      "monitoring",
      "uptime",
      "health",
      "latency",
      "alerting",
      "incidents",
      "observability",
      "operations",
      "live",
      "status",
      "real-time",
      "reliability",
      "traffic",
      "anomalies",
      "severity",
      "on-call",
      "oncall",
      "fleet",
      "pipelines",
      "freshness",
      "command center"
    ],
    "isReady": true
  },
  {
    "id": "settings-dialog",
    "name": "Settings Dialog",
    "displayName": "Settings Dialog",
    "description": "Preferences inside a modal container with searchable section navigation, so configuration happens without leaving whatever is underneath. Grouped toggles, live preview of appearance choices, rebindable shortcuts.",
    "category": "Settings - Dialog",
    "keywords": [
      "settings",
      "preferences",
      "configuration",
      "options",
      "modal",
      "dialog"
    ],
    "isReady": true
  },
  {
    "id": "settings",
    "name": "Settings Form",
    "displayName": "Settings Form",
    "description": "Preferences as one continuously scrolling form, sections stacked in order with no navigation between them. The simplest settings shape: everything reachable by scrolling.",
    "category": "Settings - Form",
    "keywords": [
      "settings",
      "preferences",
      "configuration",
      "options",
      "account"
    ],
    "isReady": true
  },
  {
    "id": "settings-sidebar",
    "name": "Settings Panels",
    "displayName": "Settings Panels",
    "description": "Preferences split into nav-switched panels: a persistent section list swaps the pane beside it, and rows edit in place rather than opening a separate form.",
    "category": "Settings - Panels",
    "keywords": [
      "settings",
      "preferences",
      "configuration",
      "options",
      "account",
      "panels"
    ],
    "isReady": true
  },
  {
    "id": "shell-nav",
    "name": "Shell Nav",
    "displayName": "Shell Nav",
    "description": "Application frame combining both navigation axes: a top menu bar with command-palette search over a resizable hierarchy rail, wrapping placeholder content. For when one axis is not enough.",
    "category": "Shell - Top Nav + Left Sidebar",
    "keywords": [
      "shell",
      "chrome",
      "layout",
      "frame",
      "navigation",
      "sidebar",
      "menu",
      "bar"
    ],
    "isReady": true
  },
  {
    "id": "side-gallery",
    "name": "Side Gallery",
    "displayName": "Side Gallery",
    "description": "Asymmetric split section: a copy column of headline, supporting text, and links held against a clustered image collage opposite. Deliberately off-balance, unlike the centered hero.",
    "category": "Gallery - Side",
    "keywords": [
      "feature",
      "banner",
      "split",
      "section",
      "marketing",
      "gallery",
      "intro"
    ],
    "isReady": true
  },
  {
    "id": "shell-side-nav",
    "name": "Side Nav",
    "displayName": "Side Nav",
    "description": "Application frame with a single collapsible, resizable left rail carrying grouped history and search, wrapping the main content. Vertical navigation only, no top bar.",
    "category": "Shell - Left Sidebar",
    "keywords": [
      "shell",
      "chrome",
      "layout",
      "frame",
      "sidebar",
      "drawer",
      "left",
      "rail",
      "navigation",
      "desktop",
      "directory",
      "workspace"
    ],
    "isReady": true
  },
  {
    "id": "table",
    "name": "Simple Table",
    "displayName": "Simple Table",
    "description": "Flat row collection where columns sort, rows select into a bulk-action toolbar, and each row carries an overflow menu. Sortable but ungrouped, with no detail pane, the baseline shape.",
    "category": "Table - Basic",
    "keywords": [
      "table",
      "list",
      "rows",
      "records",
      "grid",
      "spreadsheet",
      "roster"
    ],
    "isReady": true
  },
  {
    "id": "theme-showcase",
    "name": "Theme Showcase",
    "displayName": "Theme Showcase",
    "description": "Multi-surface comparison shell: sample product screens (a storefront with an account dialog, checkout, chat, activity and inventory) rendered in the active theme on one responsive canvas. A theme preview and design-system showcase, with an embeddable content view for an existing app shell.",
    "category": "Shell - Top Nav",
    "keywords": [
      "theme",
      "styling",
      "design system",
      "preview"
    ],
    "isReady": true
  },
  {
    "id": "shell-top-nav",
    "name": "Top Nav",
    "displayName": "Top Nav",
    "description": "Application frame with horizontal navigation only: a centered bar whose items open full-width mega-menu panels, over placeholder content that keeps the entire width.",
    "category": "Shell - Top Nav",
    "keywords": [
      "shell",
      "chrome",
      "layout",
      "frame",
      "header",
      "menu",
      "topbar",
      "navigation"
    ],
    "isReady": true
  },
  {
    "id": "table-tree",
    "name": "Tree Table",
    "displayName": "Tree Table",
    "description": "Hierarchical table where every parent row rolls up from its children — a code repository whose folders show the newest commit beneath them, beside a detail sidebar and a rendered README. Columns resize, siblings sort within their own level, arrow keys walk the rows, and search prunes the tree to matching branches.",
    "category": "Table - Tree/Hierarchical List",
    "keywords": [
      "tree",
      "hierarchy",
      "nested",
      "rows",
      "drilldown",
      "expand",
      "collapse",
      "resizable",
      "expandable",
      "file",
      "browser",
      "repository",
      "rollup",
      "parents"
    ],
    "isReady": true
  },
  {
    "id": "form-two-column",
    "name": "Two-column Form",
    "displayName": "Two-column Form",
    "description": "Form split into two columns beneath a hero header: inputs on one flank, a persistent context panel opposite that stays put while the fields scroll. Flat, single submit, no steps.",
    "category": "Form - Two-column",
    "keywords": [
      "contact",
      "lead capture",
      "intake",
      "request",
      "enquiry",
      "form",
      "configurator",
      "generator",
      "launcher",
      "calculator",
      "checklist",
      "upload",
      "side",
      "panel"
    ],
    "isReady": true
  },
  {
    "id": "form-wizard-vertical",
    "name": "Vertical Wizard",
    "displayName": "Vertical Wizard",
    "description": "Multi-step wizard with the steps in a fixed left rail that stays visible while the form scrolls, plus a side panel whose guidance follows the focused field. Suits long or unequal steps carrying uploads, previews, and dense review metadata. As width tightens the guidance drops first, then the rail rotates into a horizontal stepper above the form.",
    "category": "Form - Wizard Vertical",
    "keywords": [],
    "isReady": true
  },
  {
    "id": "work-item-detail",
    "name": "Work Item Detail",
    "displayName": "Work Item Detail",
    "description": "Single work-item detail in two columns: a title with a status selector, a description, a subtask checklist with progress, an attachments block, and a comment and activity feed in the main column, plus a property rail with assignee, dates, labels, and linked items. The shape for any tracked item with children, properties, and a comment history — a task, ticket, issue, story, bug, card, request, or work item.",
    "category": "Content - Work Item Detail",
    "keywords": [
      "task",
      "ticket",
      "issue",
      "story",
      "bug",
      "card",
      "request",
      "work item",
      "subtasks"
    ],
    "isReady": true
  }
];
export const TEMPLATE_FILTERS: string[] = ["All","AI Chat","Content","Dashboard","Form","Gallery","Login","Settings","Shell","Table","Tools"];
