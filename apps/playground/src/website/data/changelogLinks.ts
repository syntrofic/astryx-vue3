// Adapted from Astryx docsite changelogLinkify.ts, © Meta Platforms, Inc. and affiliates (MIT).
import {allComponentEntries} from './componentLibrary';

const repo = 'https://github.com/meta/astryx';
const host = new URL(repo).origin;
const RELEASE_HEADING = /^#\s+\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const OPAQUE_SPAN = /```[\s\S]*?```|`[^`]+`|\[[^\]]*\]\([^)]*\)/g;

const nameToHref = new Map<string, string>();
for (const {name} of allComponentEntries) {
  // Official changelogLinkify writes /components/Name (HTML paths).
  // Hash routes are applied at render via toSiteHref.
  nameToHref.set(name, `/components/${name}`);
  nameToHref.set('XDS' + name, `/components/${name}`);
}
const sortedNames = [...nameToHref.keys()].sort((a, b) => b.length - a.length);
const componentPattern = sortedNames.length === 0 ? null : new RegExp(
  '(?<!`|\\[)\\b(' + sortedNames.map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b(?!`|\\])',
  'g',
);

function replaceNames(text: string): string {
  if (componentPattern == null) return text;
  componentPattern.lastIndex = 0;
  return text.replace(componentPattern, match => `[${match}](${nameToHref.get(match)})`);
}

function linkifyComponents(markdown: string): string {
  if (componentPattern == null) return markdown;
  let out = '';
  let lastIndex = 0;
  for (const span of markdown.matchAll(OPAQUE_SPAN)) {
    out += replaceNames(markdown.slice(lastIndex, span.index)) + span[0];
    lastIndex = span.index + span[0].length;
  }
  return out + replaceNames(markdown.slice(lastIndex));
}

function addEmptyReleasePlaceholders(markdown: string): string {
  return markdown.split(/\n+---\n+/).map(section => {
    const trimmed = section.trim();
    return RELEASE_HEADING.test(trimmed) ? `${trimmed}\n\n_No changes in this release._` : trimmed;
  }).join('\n\n---\n\n');
}

/** Exact upstream changelog post-processing order: PRs → contributors → components. */
export function linkifyReleaseNotes(markdown: string): string {
  const withPlaceholders = addEmptyReleasePlaceholders(markdown);
  const prs = withPlaceholders.replace(/(?<!\[)#(\d+)/g, `[#$1](${repo}/pull/$1)`);
  const contributors = prs.replace(
    /^(\s*-\s+)@([A-Za-z\d](?:[A-Za-z\d-]{0,37}[A-Za-z\d])?)[ \t]*$/gm,
    `$1[@$2](${host}/$2)`,
  );
  return linkifyComponents(contributors);
}
