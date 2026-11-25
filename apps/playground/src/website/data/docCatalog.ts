import {DOC_DESCRIPTION, DOC_SECTIONS, DOC_TITLE} from './docs';
import type {DocContentBlock, DocSection} from './docs';
import guides from './guides.generated.json';
import packageDocs from './packageDocs.generated.json';

export interface SiteDocBlock extends DocContentBlock {
  section?: string;
  target?: string;
  rowIds?: string[];
}

interface SiteDocSection extends Omit<DocSection, 'content'> {
  content: SiteDocBlock[];
}

export interface SiteDocument {
  slug: string;
  route?: string;
  kind?: string;
  referenceName?: string;
  upstream?: {name: string; version: string; source: string};
  title: string;
  description: string;
  keywords: string[];
  sections: SiteDocSection[];
}

export const START_DOC = 'getting-started';
export const PACKAGE_DOCS: SiteDocument[] = packageDocs;
export const SITE_DOCS: SiteDocument[] = [
  {slug: START_DOC, title: DOC_TITLE, description: DOC_DESCRIPTION, keywords: [], sections: DOC_SECTIONS},
  ...guides,
  ...PACKAGE_DOCS,
];

const bySlug = new Map(SITE_DOCS.map(doc => [doc.slug, doc]));
const byRoute = new Map(SITE_DOCS.flatMap(doc => doc.route ? [[doc.route, doc] as const] : []));
const byWebsiteSlug = new Map(SITE_DOCS.flatMap(doc => doc.route?.includes('/')
  ? [[doc.route.replaceAll('/', '-'), doc] as const] : []));
const websiteAliases: ReadonlyMap<string, string> = new Map([
  ['core', 'packages/core'], ['richtext', 'packages/richtext'],
  ['cli-global', 'global'], ['cli-install-once', 'global'],
  ['cli-integrations', 'authoring'], ['cli-integrations-overview', 'authoring'],
  ['cli-writing-docs', 'authoring-building-blocks-docs'],
  ['cli-integrations-docs-add-a-topic', 'authoring-building-blocks-docs-add-a-topic'],
]);
export function getSiteDocument(slug: string): SiteDocument | undefined {
  const target = websiteAliases.get(slug) ?? slug.replace(/^cli-integrations-/, 'authoring-');
  return bySlug.get(slug) ?? byRoute.get(slug) ?? bySlug.get(target) ?? byWebsiteSlug.get(target);
}
const byReference = new Map(SITE_DOCS.flatMap(doc =>
  doc.kind && doc.referenceName ? [[`${doc.kind}:${doc.referenceName}`, doc] as const] : [],
));
const iconDefinitionIndex = 'cli/experimental/icon-definitions';
const referenceIndexPaths = ['cli/commands', 'cli/api/functions', 'cli/api/schemas', 'cli/api/enums', 'authoring/schemas', iconDefinitionIndex];
const iconDefinitions = new Map(
  (getSiteDocument(iconDefinitionIndex)?.sections ?? []).flatMap(section =>
    section.content.flatMap(block => (block.rowIds ?? []).flatMap((id, index) => {
      const name = block.rows?.[index]?.[0]?.replace(/^`|`$/g, '');
      if (!name) return [];
      return [[name, {name, id}] as const, [id.slice('icon-'.length), {name, id}] as const];
    })),
  ),
);
export const REFERENCE_INDEXES = referenceIndexPaths.flatMap(route => {
  const doc = getSiteDocument(route);
  return doc ? [doc] : [];
});
export function referenceIndexFor(doc: SiteDocument | undefined): SiteDocument | undefined {
  const route = doc?.route;
  if (!route) return undefined;
  return REFERENCE_INDEXES.find(index => route === index.route || route.startsWith(`${index.route}/`));
}

const featuredSlugs = [
  START_DOC, 'author-a-theme', 'color', 'elevation', 'icons', 'illustrations',
  'motion', 'browser-support', 'is-my-code-good',
];
const featuredSet = new Set(featuredSlugs);
export const FEATURED_DOCS = featuredSlugs.flatMap(slug => {
  const doc = bySlug.get(slug);
  return doc == null ? [] : [doc];
});
export const OTHER_DOCS = SITE_DOCS.filter(doc => !featuredSet.has(doc.slug) && !doc.upstream && !referenceIndexFor(doc))
  .sort((a, b) => a.title.localeCompare(b.title, 'en'));

const tokenDocs = new Map(
  SITE_DOCS.filter(doc => doc.slug.startsWith('tokens-')).map(doc => [doc.title, doc]),
);

export function tokenDocument(title: string | undefined): SiteDocument | undefined {
  return title == null ? undefined : tokenDocs.get(title);
}

export function docPath(slug: string, section?: string): string {
  const path = `/docs/${slug}`;
  return section == null ? path : `${path}#${encodeURIComponent(section)}`;
}

export function docSectionId(section: SiteDocSection, index: number): string {
  const slug = section.title.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return section.id ?? `section-${index + 1}-${slug}`;
}

// Preserve published Playground ids and resolve the upstream docsite slugs too.
export function docHeadingAnchors(doc: SiteDocument | undefined) {
  const blocks = new Map<SiteDocBlock, string>();
  const aliases = new Map<string, string>();
  const seen = new Map<string, number>();
  const used = new Set<string>();
  const sections = doc?.sections ?? [];
  for (const [index, section] of sections.entries()) {
    used.add(docSectionId(section, index));
    for (const block of section.content) {
      for (const rowId of block.rowIds ?? []) used.add(rowId);
    }
  }
  function officialId(label: string, fallback: string): string {
    const base = label.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || fallback;
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return count === 1 ? base : `${base}-${count}`;
  }
  for (const [index, section] of sections.entries()) {
    const current = docSectionId(section, index);
    const upstream = officialId(section.title, 'section');
    if (upstream !== current && !used.has(upstream)) aliases.set(upstream, current);
    for (const block of section.content) {
      if (block.type !== 'heading' || !block.text) continue;
      const preferred = officialId(`${section.title} ${block.text}`, `${upstream}-heading`);
      let id = preferred;
      for (let suffix = 2; used.has(id) || aliases.has(id); suffix += 1) id = `${preferred}-${suffix}`;
      used.add(id);
      blocks.set(block, id);
    }
  }
  return {blocks, aliases};
}

export function formatDocCommands(text: string): string {
  return text
    .replace(/\{@command ([^}]+)\}/g, 'astryx $1')
    .replace(/\{@pm ([^}]+)\}/g, 'npm $1');
}

export function formatDocProse(text: string, slug: string): string {
  return formatDocCommands(text)
    .replace(/\{@link (?:@astryxdesign\/cli:)?(?:(\w+(?:-\w+)*):)?([^}]+)\}/g, (_match, type: string | undefined, target: string) => {
      const [targetSlug = '', section] = target.split('#', 2);
      if (type === 'icon-definition') {
        const icon = iconDefinitions.get(targetSlug);
        if (icon) return `[${icon.name}](#${docPath(iconDefinitionIndex, icon.id)})`;
      }
      const knownKind = type === 'command' || type === 'function' || type === 'schema' || type === 'enum';
      const doc = knownKind ? byReference.get(`${type}:${targetSlug}`) : getSiteDocument(targetSlug);
      if (doc != null) return `[${doc.title}](#${docPath(doc.slug, section)})`;
      return type === 'command' ? `\`astryx ${target}\`` : target;
    })
    .replace(/\]\(#(?!\/)([^)]+)\)/g, (_match, section: string) => `](#${docPath(slug, section)})`);
}
