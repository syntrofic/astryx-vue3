/**
 * 官方模板：`table-page`（Searchable Table / 发票行项目）的数据层。
 *
 * 逐字搬运自 `@astryxdesign/cli@0.7.17` 的
 * `assets/templates/pages/table-page/page.tsx` 数据段（第 228-475 行）；
 * 仅做机械改动：`const`/`type`/`interface` → 加 `export`，并移除未被 Vue 版
 * 使用的 `SEARCH_FIELDS`（列过滤 UI 的替代方案见 docs/templates.md）。
 *
 * 金额一律整数分（官方原则）：只在展示层用 Intl.NumberFormat 格式化。
 */

// ============= DATA =============

export type LineCategory = 'design' | 'development' | 'content' | 'project';

/**
 * How the line is priced. Hourly lines vary with the time booked against them
 * and are the ones a client queries; fixed-fee lines were agreed up front.
 */
export type BillingBasis = 'hourly' | 'fixed';

export interface LineItem extends Record<string, unknown> {
  id: string;
  description: string;
  category: LineCategory;
  basis: BillingBasis;
  /** Hours booked on an hourly line, or units delivered on a fixed-fee one. */
  quantity: number;
  /** Integer cents. Dollars are a formatting concern, never a stored one. */
  unitPriceCents: number;
}

/** A line with its extended amount precomputed, so `amount` is sortable. */
export interface InvoiceRow extends LineItem {
  amountCents: number;
}

export const CATEGORY_LABEL: Record<LineCategory, string> = {
  design: 'Design',
  development: 'Development',
  content: 'Content',
  project: 'Project management',
};

export const LINE_ITEMS: LineItem[] = [
  {
    id: 'li-01',
    description: 'Discovery workshop',
    category: 'design',
    basis: 'fixed',
    quantity: 1,
    unitPriceCents: 240_000,
  },
  {
    id: 'li-02',
    description: 'Stakeholder interviews',
    category: 'design',
    basis: 'hourly',
    quantity: 12,
    unitPriceCents: 14_500,
  },
  {
    id: 'li-03',
    description: 'User research synthesis',
    category: 'design',
    basis: 'hourly',
    quantity: 18,
    unitPriceCents: 14_500,
  },
  {
    id: 'li-04',
    description: 'Wireframes — key templates',
    category: 'design',
    basis: 'hourly',
    quantity: 34,
    unitPriceCents: 14_500,
  },
  {
    id: 'li-05',
    description: 'Visual design system',
    category: 'design',
    basis: 'fixed',
    quantity: 1,
    unitPriceCents: 680_000,
  },
  {
    id: 'li-06',
    description: 'Page designs — 14 templates',
    category: 'design',
    basis: 'hourly',
    quantity: 62,
    unitPriceCents: 14_500,
  },
  {
    id: 'li-07',
    description: 'Prototype & usability testing',
    category: 'design',
    basis: 'hourly',
    quantity: 22,
    unitPriceCents: 14_500,
  },
  {
    id: 'li-08',
    description: 'Frontend build — component library',
    category: 'development',
    basis: 'hourly',
    quantity: 88,
    unitPriceCents: 16_500,
  },
  {
    id: 'li-09',
    description: 'Frontend build — page templates',
    category: 'development',
    basis: 'hourly',
    quantity: 104,
    unitPriceCents: 16_500,
  },
  {
    id: 'li-10',
    description: 'CMS setup & content modelling',
    category: 'development',
    basis: 'hourly',
    quantity: 40,
    unitPriceCents: 16_500,
  },
  {
    id: 'li-11',
    description: 'Search & filtering integration',
    category: 'development',
    basis: 'hourly',
    quantity: 26,
    unitPriceCents: 16_500,
  },
  {
    id: 'li-12',
    description: 'Analytics & tag manager setup',
    category: 'development',
    basis: 'hourly',
    quantity: 10,
    unitPriceCents: 16_500,
  },
  {
    id: 'li-13',
    description: 'Accessibility audit & remediation',
    category: 'development',
    basis: 'fixed',
    quantity: 1,
    unitPriceCents: 320_000,
  },
  {
    id: 'li-14',
    description: 'Cross-browser QA',
    category: 'development',
    basis: 'hourly',
    quantity: 24,
    unitPriceCents: 13_500,
  },
  {
    id: 'li-15',
    description: 'Copywriting — 14 pages',
    category: 'content',
    basis: 'hourly',
    quantity: 36,
    unitPriceCents: 12_500,
  },
  {
    id: 'li-16',
    description: 'Content migration',
    category: 'content',
    basis: 'hourly',
    quantity: 28,
    unitPriceCents: 9_500,
  },
  {
    id: 'li-17',
    description: 'Stock photography licences',
    category: 'content',
    basis: 'fixed',
    quantity: 24,
    unitPriceCents: 1_800,
  },
  {
    id: 'li-18',
    description: 'Project management — 12 weeks',
    category: 'project',
    basis: 'fixed',
    quantity: 12,
    unitPriceCents: 85_000,
  },
  {
    id: 'li-19',
    description: 'Training & handover session',
    category: 'project',
    basis: 'fixed',
    quantity: 2,
    unitPriceCents: 120_000,
  },
];

/** Extended amounts are precomputed so the Amount column has a value to sort. */
export const ROWS: InvoiceRow[] = LINE_ITEMS.map(item => ({
  ...item,
  amountCents: item.quantity * item.unitPriceCents,
}));

/** Invoice-wide, so a line's share does not move when the view is filtered. */
export const INVOICE_SUBTOTAL_CENTS = ROWS.reduce(
  (sum, item) => sum + item.amountCents,
  0,
);

/**
 * The segmented control answers one question — "which lines are time-based?" —
 * and leaves every other cut to the search and the column filters. Two segments
 * is the ceiling for a control that sits in front of a query builder.
 */
export const BASIS_FILTERS: {value: BillingBasis | 'all'; label: string}[] = [
  {value: 'all', label: 'All lines'},
  {value: 'hourly', label: 'Hourly'},
];


export const TAX_RATE = 0.0875;

/** Static invoice facts. Rendered as a MetadataList, not as table columns —
 * they describe the whole document, so repeating them per row would be noise. */
export const INVOICE_DETAILS: {label: string; value: string}[] = [
  {label: 'Billed to', value: 'Brightwater Coffee Co.'},
  {label: 'Project', value: 'Website redesign'},
  {label: 'Issue date', value: 'Mar 31, 2026'},
  {label: 'Due date', value: 'Apr 30, 2026'},
  {label: 'Payment terms', value: 'Net 30'},
  {label: 'Purchase order', value: 'PO-4471'},
];
