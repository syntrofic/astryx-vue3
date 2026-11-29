// Adapted from Astryx v0.7.17 sitemap.ts, componentSidebarData.ts, changelogPages.ts
// and the groupedComponentRegistry section of scripts/generate-data.mjs,
// © Meta Platforms, Inc. and affiliates (MIT).
//
// Upstream-faithful sitemap derivation. The serialization is byte-identical to
// the upstream docsite's /sitemap.xml (510 URLs, verified against the pinned
// dev server) because every input — component grouping, readiness, docs topics,
// template metadata, blog dates, changelog pagination — is byte-exact registry
// data snapshotted from the pinned upstream revision.
//
// URL FORM: machine-consumed surfaces (sitemap.xml, robots.txt, rss.xml,
// llms.txt, blog .txt) deliberately use the canonical upstream paths and host
// — `https://astryx.atmeta.com/...` — exactly as upstream emits them. The
// hash-routing adaptation of this SPA (`#<path>`) applies only to interactive
// pages and navigation; agents and crawlers read these files as data, so no
// hash form ever appears here. DidYouMean is the one consumer that takes the
// plain paths and re-anchors them into the hash router at render time.
import componentRegistry from './componentRegistry.generated.json';
import guides from './guides.generated.json';
import packageRegistry from './packageRegistry.generated.json';
import templateRegistry from './templateRegistry.generated.json';
import blogRegistry from './blog.generated.json';
import changelogEntries from './changelog.generated.json';

/** Canonical origin of the upstream docsite (upstream `SITE_URL` default). */
export const SITE_URL = 'https://astryx.atmeta.com';

export const CHANGELOG_PAGE_TITLE = "What's New";
const CHANGELOG_PATH = '/changelog';
const DEFAULT_PACKAGE = '@astryxdesign/core';
const CLI_PACKAGE = '@astryxdesign/cli';
const THEME_PACKAGE_PREFIX = '@astryxdesign/theme-';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface RawComponentEntry {
  name: string;
  displayName: string;
  directory: string;
  group: string | null;
  parentDoc: string | null;
  hidden: boolean;
  isReady: boolean;
  description: string;
}

interface GroupedEntry {
  type: 'entry';
  name: string;
  displayName: string;
  href: string;
  description?: string;
}

interface GroupedGroup {
  type: 'group';
  label: string;
  displayName: string;
  description?: string;
  entries: Array<Omit<GroupedEntry, 'type' | 'description'>>;
}

type ComponentItem = GroupedEntry | GroupedGroup;

interface GroupedComponents {
  items: ComponentItem[];
  utilities: Array<{name: string; displayName: string; href: string}>;
}

function humanizeGroupLabel(label: string): string {
  return label
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .trim();
}

/**
 * Port of the upstream `generateGroupedComponentRegistry` (generate-data.mjs):
 * per package, entries fold into groups by `group`, hook directory, or hook
 * parentDoc; standalone hooks and `Utilities` members become utilities.
 */
function generateGroupedComponents(
  allComponents: Record<string, RawComponentEntry[]>,
): Record<string, GroupedComponents> {
  const results: Record<string, GroupedComponents> = {};

  for (const [pkgName, entries] of Object.entries(allComponents)) {
    const utilities: GroupedComponents['utilities'] = [];
    const groups = new Map<string, Array<GroupedEntry & {href: string}>>();
    const ungrouped: Array<Omit<GroupedEntry, 'type'>> = [];

    const parentDocsWithComponents = new Set<string>();
    for (const e of entries) {
      if (e.parentDoc && !e.name.startsWith('use') && !e.hidden) {
        parentDocsWithComponents.add(e.parentDoc);
      }
    }

    for (const entry of entries) {
      if (entry.hidden) continue;
      const isHook = entry.name.startsWith('use');
      const {displayName} = entry;

      const grouped = (label: string) => {
        if (!groups.has(label)) groups.set(label, []);
        groups.get(label)!.push({
          type: 'entry',
          name: entry.name,
          displayName,
          href: `/components/${entry.name}`,
          description: entry.description,
        });
      };

      if (
        entry.group === 'Utilities' ||
        (isHook && !entry.parentDoc && entry.directory === 'hooks')
      ) {
        utilities.push({name: entry.name, displayName, href: `/components/${entry.name}`});
        continue;
      }
      if (entry.group) {
        grouped(entry.group);
        continue;
      }
      if (isHook && !entry.parentDoc && entry.directory !== 'hooks') {
        grouped(entry.directory);
        continue;
      }
      if (isHook && entry.parentDoc && parentDocsWithComponents.has(entry.parentDoc)) {
        grouped(entry.parentDoc);
        continue;
      }
      if (isHook) {
        utilities.push({name: entry.name, displayName, href: `/components/${entry.name}`});
        continue;
      }
      ungrouped.push({
        name: entry.name,
        displayName,
        href: `/components/${entry.name}`,
        description: entry.description,
      });
    }

    const items: Array<{sortKey: string; item: ComponentItem}> = [];
    for (const [label, members] of groups) {
      members.sort((a, b) => a.name.localeCompare(b.name));
      if (members.length === 1) {
        const member = members[0]!;
        items.push({
          sortKey: member.name,
          item: {
            type: 'entry',
            name: member.name,
            displayName: member.displayName,
            href: member.href,
            description: member.description,
          },
        });
      } else {
        const canonical = members.find(m => m.name === label);
        const groupDisplayName = canonical
          ? canonical.displayName
          : humanizeGroupLabel(label);
        items.push({
          sortKey: label,
          item: {
            type: 'group',
            label,
            displayName: groupDisplayName,
            description: (canonical ?? members[0])?.description,
            entries: members.map(m => ({name: m.name, displayName: m.displayName, href: m.href})),
          },
        });
      }
    }
    for (const entry of ungrouped) {
      items.push({
        sortKey: entry.name,
        item: {type: 'entry', ...entry},
      });
    }
    items.sort((a, b) => a.sortKey.localeCompare(b.sortKey));

    results[pkgName] = {
      items: items.map(i => i.item),
      utilities: utilities.sort((a, b) => a.name.localeCompare(b.name)),
    };
  }
  return results;
}

interface SidebarEntry extends GroupedEntry {
  packageName: string;
  isReady: boolean;
}

type SidebarItem =
  | SidebarEntry
  | (Omit<GroupedGroup, 'entries'> & {
      packageName: string;
      isReady: boolean;
      entries: SidebarEntry[];
    });

function sortItems(items: SidebarItem[]): void {
  items.sort((a, b) => {
    const aKey = a.type === 'entry' ? a.name : a.label;
    const bKey = b.type === 'entry' ? b.name : b.label;
    return aKey.localeCompare(bKey);
  });
}

/**
 * Port of upstream `flattenComponentSidebarEntries` (componentSidebarData.ts):
 * ready entries merge across packages into one alphabetical family view with
 * groups flattened in place, then ready utilities, then each canary package's
 * items and utilities. The resulting order is exactly the upstream sitemap's
 * component URL order.
 */
function flattenComponentSidebarEntries(
  components: Record<string, RawComponentEntry[]>,
  groupedComponents: Record<string, GroupedComponents>,
  packageNames: Array<{name: string; displayName: string}>,
): SidebarEntry[] {
  const componentReadiness = new Map(
    Object.entries(components).flatMap(([packageName, entries]) =>
      entries.map(entry => [`${packageName}:${entry.name}`, entry.isReady] as const),
    ),
  );
  const packageDisplayNames = new Map(packageNames.map(pkg => [pkg.name, pkg.displayName]));

  const enrichEntry = (entry: Omit<GroupedEntry, 'type'> & {type?: 'entry'; description?: string}, packageName: string): SidebarEntry => ({
    type: 'entry',
    description: '',
    ...entry,
    packageName,
    isReady: componentReadiness.get(`${packageName}:${entry.name}`) ?? true,
  } as SidebarEntry);

  const enrichItem = (item: ComponentItem, packageName: string): SidebarItem => {
    if (item.type === 'entry') {
      return enrichEntry(item, packageName);
    }
    const entries = item.entries.map(entry =>
      enrichEntry({...entry, description: ''}, packageName),
    );
    return {
      ...item,
      packageName,
      isReady: entries.every(entry => entry.isReady),
      entries,
    };
  };

  const packageItems = (packageName: string, isReady: boolean) => {
    const grouped = groupedComponents[packageName]!;
    const componentItems: SidebarItem[] = [];
    const utilities = grouped.utilities
      .map(entry => enrichEntry({...entry, description: ''}, packageName))
      .filter(entry => entry.isReady === isReady);

    for (const rawItem of grouped.items) {
      const item = enrichItem(rawItem, packageName);
      if (item.type === 'entry') {
        if (item.isReady === isReady) {
          componentItems.push(item);
        }
        continue;
      }
      const entries = item.entries.filter(entry => entry.isReady === isReady);
      if (entries.length > 0) {
        componentItems.push({...item, entries, isReady});
      }
    }

    sortItems(componentItems);
    utilities.sort((a, b) => a.name.localeCompare(b.name));
    return {componentItems, utilities};
  };

  const componentItems: SidebarItem[] = [];
  const componentGroups = new Map<string, Extract<SidebarItem, {type: 'group'}>>();
  const utilities: SidebarEntry[] = [];
  const canaryCategories: Array<{
    packageName: string;
    displayName: string;
    componentItems: SidebarItem[];
    utilities: SidebarEntry[];
  }> = [];

  const groupedPackages = Object.keys(groupedComponents).sort(
    (a, b) => Number(b === DEFAULT_PACKAGE) - Number(a === DEFAULT_PACKAGE),
  );

  for (const packageName of groupedPackages) {
    const ready = packageItems(packageName, true);
    for (const item of ready.componentItems) {
      if (item.type === 'entry') {
        componentItems.push(item);
      } else {
        const existing = componentGroups.get(item.label);
        if (!existing) {
          componentGroups.set(item.label, item);
        } else {
          existing.entries.push(...item.entries);
          existing.entries.sort((a, b) => a.name.localeCompare(b.name));
          if (existing.packageName !== item.packageName) {
            existing.packageName = 'multiple';
          }
        }
      }
    }
    utilities.push(...ready.utilities);

    const canary = packageItems(packageName, false);
    if (canary.componentItems.length > 0 || canary.utilities.length > 0) {
      canaryCategories.push({
        packageName,
        displayName: packageDisplayNames.get(packageName) ?? packageName,
        ...canary,
      });
    }
  }

  componentItems.push(...componentGroups.values());
  sortItems(componentItems);
  utilities.sort((a, b) => a.name.localeCompare(b.name));
  canaryCategories.sort((a, b) => a.displayName.localeCompare(b.displayName));

  const entries: SidebarEntry[] = [];
  const appendItems = (items: SidebarItem[]) => {
    for (const item of items) {
      if (item.type === 'entry') {
        entries.push(item);
      } else {
        entries.push(...item.entries);
      }
    }
  };
  appendItems(componentItems);
  entries.push(...utilities);
  for (const category of canaryCategories) {
    appendItems(category.componentItems);
    entries.push(...category.utilities);
  }
  return entries;
}

/* ------------------------------------------------------------------ changelog */

function packagePriority(pkg: string): number {
  if (pkg === DEFAULT_PACKAGE) return 0;
  if (pkg === CLI_PACKAGE) return 1;
  return 2;
}

function packageSlug(name: string): string {
  return name.replace(/^@[^/]+\//, '');
}

function displayedEntries<T extends {pkg: string}>(entries: T[]): T[] {
  return entries
    .filter(entry => !entry.pkg.startsWith(THEME_PACKAGE_PREFIX))
    .sort((a, b) => packagePriority(a.pkg) - packagePriority(b.pkg));
}

function changelogPagePath(slug: string, page: number, defaultSlug: string): string {
  if (page > 1) {
    return `${CHANGELOG_PATH}/${slug}/${page}`;
  }
  return slug === defaultSlug ? CHANGELOG_PATH : `${CHANGELOG_PATH}/${slug}`;
}

/* --------------------------------------------------------------------- pages */

export interface SitemapPage {
  /** Canonical path form, e.g. `/components/AppShell` (no host, no hash). */
  path: string;
  title: string;
  changeFrequency: 'weekly' | 'monthly';
  priority: number;
  /** ISO date for blog posts, from the post's publication date. */
  lastModified?: string;
}

let cachedPages: SitemapPage[] | undefined;

/**
 * Port of upstream `getSitemapPages()` (sitemap.ts): static entries, then every
 * component (sidebar flatten order), every doc topic and non-theme package,
 * every template, every blog post, and every paginated changelog page.
 */
export function getSitemapPages(): SitemapPage[] {
  if (cachedPages) return cachedPages;

  const pages: SitemapPage[] = [];
  const push = (
    path: string,
    title: string,
    changeFrequency: 'weekly' | 'monthly',
    priority: number,
    lastModified?: string,
  ) => {
    pages.push({path, title, changeFrequency, priority, ...(lastModified ? {lastModified} : {})});
  };

  push('/', 'Home', 'weekly', 1);
  push('/components', 'Components', 'weekly', 0.9);
  push('/docs', 'Docs', 'weekly', 0.9);
  push('/templates', 'Templates', 'weekly', 0.8);
  push('/themes', 'Themes', 'weekly', 0.8);
  push('/blog', 'Blog', 'weekly', 0.8);
  push('/changelog', CHANGELOG_PAGE_TITLE, 'weekly', 0.6);
  push('/community', 'Community', 'monthly', 0.5);
  push('/playground', 'Playground', 'monthly', 0.6);
  push('/llms.txt', 'LLMs.txt', 'weekly', 0.5);

  const components = componentRegistry.components as unknown as Record<string, RawComponentEntry[]>;
  const grouped = generateGroupedComponents(components);
  const flat = flattenComponentSidebarEntries(
    components,
    grouped,
    packageRegistry.packages.map(pkg => ({name: pkg.name, displayName: pkg.displayName})),
  );
  for (const component of flat) {
    push(`/components/${component.name}`, component.displayName, 'weekly', 0.7);
  }

  const isThemePackage = (name: string) => name.includes('theme-');
  const docEntries = [
    ...guides.map(topic => ({slug: topic.topic, title: topic.title})),
    ...packageRegistry.packages
      .filter(pkg => !isThemePackage(pkg.name))
      .map(pkg => ({
        slug: pkg.name.replace('@astryxdesign/', ''),
        title: pkg.displayName,
      })),
  ];
  for (const {slug, title} of docEntries) {
    push(`/docs/${slug}`, title, 'weekly', 0.7);
  }

  for (const template of templateRegistry.templateMetadata) {
    push(`/templates/${template.slug}`, template.name, 'monthly', 0.6);
  }

  for (const post of blogRegistry.posts) {
    // Upstream `new Date(post.date)` — a date-only string parses as UTC midnight
    // and Next.js serializes it in `<lastmod>` as ISO with `.000Z`.
    push(`/blog/${post.slug}`, post.title, 'monthly', 0.6, post.date ? new Date(post.date).toISOString() : undefined);
  }

  // The changelog registry is pre-split at snapshot time with the upstream
  // RELEASES_PER_PAGE=5 pagination, so pageCount here is the upstream count.
  const entries = changelogEntries.map(entry => ({pkg: entry.name, pageCount: entry.pageCount}));
  const displayed = displayedEntries(entries);
  const coreEntry = displayed.find(entry => entry.pkg === DEFAULT_PACKAGE);
  const defaultSlug = packageSlug((coreEntry ?? displayed[0])?.pkg ?? '');
  const changelogNames = new Map(displayed.map(entry => [packageSlug(entry.pkg), entry.pkg]));
  const pageList = displayed.flatMap(entry => {
    const slug = packageSlug(entry.pkg);
    return Array.from({length: entry.pageCount}, (_, index) => ({slug, page: index + 1}));
  });
  for (const {slug, page} of pageList.filter(({slug, page}) => page > 1 || slug !== defaultSlug)) {
    push(
      changelogPagePath(slug, page, defaultSlug),
      page > 1
        ? `${CHANGELOG_PAGE_TITLE}: ${changelogNames.get(slug)}, page ${page}`
        : `${CHANGELOG_PAGE_TITLE}: ${changelogNames.get(slug)}`,
      'weekly',
      page > 1 ? 0.3 : 0.5,
    );
  }

  cachedPages = pages;
  return pages;
}

/**
 * Serialize exactly like Next.js `MetadataRoute.Sitemap`: no indentation, one
 * element per line, `<lastmod>` only when present, trailing newline.
 */
export function serializeSitemapXml(pages: SitemapPage[], host: string = SITE_URL): string {
  const url = (path: string) => new URL(path, host).toString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
  .map(
    page => `<url>
<loc>${url(page.path)}</loc>${page.lastModified ? `
<lastmod>${page.lastModified}</lastmod>` : ''}
<changefreq>${page.changeFrequency}</changefreq>
<priority>${page.priority}</priority>
</url>`,
  )
  .join('\n')}
</urlset>
`;
}

/** The `{path, title}` projection DidYouMean ranks against a missing path. */
export function sitemapPageIndex(pages: SitemapPage[] = getSitemapPages()): string {
  return JSON.stringify(pages.map(({path, title}) => ({path, title})));
}
