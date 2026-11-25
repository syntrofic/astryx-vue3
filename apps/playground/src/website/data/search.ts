import type {SearchableItem, SearchSource} from '@syntrofic/core/Typeahead';
import {componentSection, templateSection} from '../router';
import {COMPONENTS} from './components';
import {SITE_DOCS, docPath, docSectionId, formatDocCommands} from './docCatalog';
import {TEMPLATES} from './templates';
import {CHANGELOG_PACKAGES, changelogPath, releaseSection} from './changelog';
import {BLOG_POSTS, blogAuthor, blogPath, blogTypeLabel} from './blog';

interface Entry extends SearchableItem {
  description: string;
  text: string;
  group: string;
}

const displayText = (text: string) => formatDocCommands(text)
  .replace(/\{@link (?:\w+:)?([^}]+)\}/g, '$1')
  .replace(/\s+/g, ' ').trim();

const pages: Entry[] = [
  {id: '/docs/getting-started', label: 'Getting Started', description: 'Add Astryx to your project', text: '', group: 'Page'},
  {id: '/components', label: 'Components', description: 'Browse the component library', text: '', group: 'Page'},
  {id: '/templates', label: 'Templates', description: 'Browse page templates', text: '', group: 'Page'},
  {id: '/themes', label: 'Themes', description: 'Preview the available themes', text: '', group: 'Page'},
  {id: '/playground', label: 'Playground', description: 'Explore runnable Vue templates', text: '', group: 'Page'},
  {id: '/changelog', label: 'Changelog', description: 'Upstream Astryx release notes', text: '', group: 'Page'},
  {id: '/blog', label: 'Blog', description: 'Astryx releases, guides, and stories', text: '', group: 'Page'},
  {id: '/community', label: 'Community', description: 'Find contribution paths, design resources, and Astryx community channels', text: '', group: 'Page'},
];

function iconEntries(path: string, rows: string[][] | undefined, ids: string[] | undefined): Entry[] {
  return (ids ?? []).flatMap((id, index) => {
    const row = rows?.[index];
    if (!row?.[0]) return [];
    return [{
      id: docPath(path, id),
      label: row[0].replace(/^`|`$/g, ''),
      description: displayText(row[1] ?? ''),
      text: displayText(row.slice(2).join(' ')),
      group: 'Icon definition',
    }];
  });
}

const entries: Entry[] = [
  ...pages.slice(1),
  ...BLOG_POSTS.map(post => ({
    id: blogPath(post.slug),
    label: post.title,
    description: displayText(post.description),
    text: displayText([post.body, blogTypeLabel(post.type), ...post.tags, ...post.authors.map(key => blogAuthor(key).name)].join(' ')),
    group: 'Blog post',
  })),
  ...CHANGELOG_PACKAGES.flatMap(pkg => pkg.releases.map(release => ({
    id: changelogPath(pkg.slug, release.page, releaseSection(release.version)),
    label: `${pkg.name} ${release.version}`,
    description: release.categories.join(' · ') || 'Upstream Astryx release',
    text: 'release notes changelog',
    group: 'Release',
  }))),
  ...SITE_DOCS.flatMap(doc => [{
    id: docPath(doc.slug),
    label: doc.title,
    description: displayText(doc.description),
    text: doc.keywords.join(' '),
    group: doc.upstream ? 'Upstream package' : 'Guide',
  }, ...doc.sections.flatMap((section, index) => [{
    id: docPath(doc.slug, docSectionId(section, index)),
    label: section.title,
    description: doc.title,
    text: displayText(section.content.flatMap(block => [
      block.text, block.label, block.code, block.section, block.target,
      ...(block.items ?? []), ...(block.headers ?? []), ...(block.rows ?? []).flat(),
    ]).filter(Boolean).join(' ')),
    group: 'Guide section',
  }, ...section.content.flatMap(block => iconEntries(doc.route ?? doc.slug, block.rows, block.rowIds))])]),
  ...COMPONENTS.flatMap(group => group.components.map(component => ({
    id: `/components#${componentSection(component.name)}`,
    label: component.displayName,
    description: displayText(component.description),
    text: `${component.name} ${component.group} ${group.category}`,
    group: 'Component',
  }))),
  ...TEMPLATES.map(template => ({
    id: `/templates#${templateSection(template.id)}`,
    label: template.displayName,
    description: displayText(template.description),
    text: `${template.name} ${template.category} ${template.keywords.join(' ')}`,
    group: 'Template',
  })),
];

const normalize = (value: string) => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
const index = entries.map(entry => ({
  entry,
  title: normalize(entry.label),
  description: normalize(entry.description),
  text: normalize(entry.text),
}));

function excerpt(text: string, term: string): string {
  if (text.length <= 120) return text;
  const match = normalize(text).indexOf(term);
  const start = Math.max(0, match - 40);
  const end = start + 120;
  return `${start > 0 ? '…' : ''}${text.slice(start, end).trim()}${end < text.length ? '…' : ''}`;
}

export const siteSearch: SearchSource = {
  bootstrap: () => pages,
  search(query) {
    const normalized = normalize(query.trim());
    if (!normalized) return pages;
    const words = normalized.split(/\s+/);
    const ranked = index.flatMap(({entry, title, description, text}) => {
      let score = title === normalized ? 80 : title.startsWith(normalized) ? 40 : 0;
      let firstBodyWord: string | undefined;
      for (const word of words) {
        if (title.includes(word)) score += 12;
        else if (description.includes(word)) score += 4;
        else if (text.includes(word)) {
          score += 1;
          firstBodyWord ??= word;
        } else {
          return [];
        }
      }
      return [{entry, score, firstBodyWord}];
    });
    return ranked.sort((a, b) => b.score - a.score).slice(0, 30)
      .map(({entry, firstBodyWord}) => ({
        ...entry,
        description: firstBodyWord != null && entry.group === 'Blog post'
          ? excerpt(entry.text, firstBodyWord)
          : firstBodyWord != null && entry.group === 'Guide section'
            ? `${entry.description} · ${excerpt(entry.text, firstBodyWord)}`
            : excerpt(entry.description, normalized),
      }));
  },
};

export const searchEntry = (item: SearchableItem) => item as Entry;
