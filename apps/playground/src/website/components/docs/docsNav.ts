/**
 * 文档侧栏数据 —— 移植上游 apps/docsite/src/components/docsSidebarData.ts 的
 * docsSidebarGroups() 逻辑：按标题字母序、parent 字段一级嵌套
 * （parent 本身缺失或已嵌套的保持顶层）。
 */
import {SITE_DOCS, PACKAGE_DOCS} from '../../data/docCatalog';

export interface DocsNavItem {
  /** 显示标签（上游 label）。 */
  label: string;
  /** hash 路由 href，如 `#/docs/theme`。 */
  href: string;
  /** canonical slug（guide 页）或包 slug（`packages/<x>`）。 */
  slug: string;
  children: DocsNavItem[];
}

export interface DocsNavGroup {
  id: 'guide' | 'foundations' | 'libraries' | 'canary';
  label: string;
  collapsible: boolean;
  defaultCollapsed: boolean;
  items: DocsNavItem[];
}

function byTitle(a: {title: string}, b: {title: string}) {
  return a.title.localeCompare(b.title);
}

function nestPages(
  pages: {slug: string; title: string; parent?: string}[],
): DocsNavItem[] {
  const sorted = [...pages].sort(byTitle);
  const bySlug = new Map(sorted.map(page => [page.slug, page]));
  const isNested = new Set(sorted.filter(p => p.parent != null).map(p => p.slug));

  const items: DocsNavItem[] = [];
  const itemBySlug = new Map<string, DocsNavItem>();

  for (const page of sorted) {
    const item: DocsNavItem = {
      label: page.title,
      href: `#/docs/${page.slug}`,
      slug: page.slug,
      children: [],
    };
    itemBySlug.set(page.slug, item);
    items.push(item);
  }

  // 一级嵌套：child 移到 parent 条目下；parent 缺失或自身已嵌套时留在顶层。
  for (const page of sorted) {
    if (page.parent == null) continue;
    const parentPage = bySlug.get(page.parent);
    const parentItem = itemBySlug.get(page.parent);
    if (!parentPage || !parentItem) continue;
    if (parentPage.parent != null) continue; // 只嵌套一级
    const item = itemBySlug.get(page.slug);
    if (!item) continue;
    parentItem.children.push(item);
    const idx = items.indexOf(item);
    if (idx >= 0) items.splice(idx, 1);
  }
  void isNested;

  // 子项按标题排序（上游 byTitle 应用于 children 数组）
  for (const item of items) {
    item.children.sort((a, b) => a.label.localeCompare(b.label));
  }
  return items;
}

/** 上游 docsSidebarGroups 的分组输出。 */
export function docsSidebarGroups(): {
  documentation: DocsNavItem[];
  groups: DocsNavGroup[];
} {
  // 分组归属按 parent 链根继承：parent 为 foundations 页的子页随父进入
  // Foundations（上游 cli-experimental-icon-* 虽 category=guide 也嵌在 Icons 下）。
  const categoryOf = new Map(SITE_DOCS.map(doc => [doc.slug, doc.category]));
  const effectiveCategory = (doc: {slug: string; category: string; parent?: string | null}) =>
    doc.parent != null && categoryOf.has(doc.parent)
      ? categoryOf.get(doc.parent)
      : doc.category;

  const guides = SITE_DOCS.filter(
    doc => effectiveCategory(doc) === 'guide' && !doc.upstream,
  ).map(doc => ({slug: doc.slug, title: doc.title, parent: doc.parent ?? undefined}));

  const foundations = SITE_DOCS.filter(
    doc => effectiveCategory(doc) === 'foundations' && !doc.upstream,
  ).map(doc => ({slug: doc.slug, title: doc.title, parent: doc.parent ?? undefined}));

  const gettingStarted = SITE_DOCS.find(doc => doc.slug === 'getting-started');

  // tokens 固定在 foundations 首位，其余按标题字母序（上游顺序）
  const foundationItems = nestPages(foundations);
  const tokensIdx = foundationItems.findIndex(item => item.slug === 'tokens');
  if (tokensIdx > 0) {
    const [tokens] = foundationItems.splice(tokensIdx, 1);
    foundationItems.unshift(tokens);
  }

  const stablePackages = PACKAGE_DOCS.filter(pkg => !pkg.canaryOnly).sort((a, b) =>
    a.package.localeCompare(b.package),
  );
  const canaryPackages = PACKAGE_DOCS.filter(pkg => pkg.canaryOnly).sort((a, b) =>
    a.package.localeCompare(b.package),
  );

  return {
    documentation: [
      {
        label: gettingStarted?.title ?? 'Getting Started',
        href: '#/docs/getting-started',
        slug: 'getting-started',
        children: [],
      },
      {label: "What's New", href: '#/changelog', slug: 'changelog', children: []},
    ],
    groups: [
      {
        id: 'guide',
        label: 'Guide',
        collapsible: true,
        defaultCollapsed: false,
        items: nestPages(guides.filter(g => g.slug !== 'getting-started')),
      },
      {
        id: 'foundations',
        label: 'Foundations',
        collapsible: true,
        defaultCollapsed: false,
        items: foundationItems,
      },
      {
        id: 'libraries',
        label: 'Libraries',
        collapsible: true,
        defaultCollapsed: false,
        items: stablePackages.map(pkg => ({
          label: pkg.package,
          href: `#/docs/${pkg.package.replace('@astryxdesign/', '')}`,
          slug: `packages/${pkg.package.replace('@astryxdesign/', '')}`,
          children: [],
        })),
      },
      {
        id: 'canary',
        label: 'Canary libraries',
        collapsible: true,
        defaultCollapsed: false,
        items: canaryPackages.map(pkg => ({
          label: pkg.title,
          href: `#/docs/${pkg.package.replace('@astryxdesign/', '')}`,
          slug: `packages/${pkg.package.replace('@astryxdesign/', '')}`,
          children: [],
        })),
      },
    ],
  };
}
