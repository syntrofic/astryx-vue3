// Adapted from Astryx docsite changelogLinkify.ts, © Meta Platforms, Inc. and affiliates (MIT).
import {componentSection} from '../router';
import {COMPONENTS} from './components';

const repo = 'https://github.com/meta/astryx';
const names = COMPONENTS.flatMap(group => group.components.flatMap(component =>
  [component.name, 'XDS' + component.name],
));
const components = new RegExp(
  '\\b(' + names.sort((a, b) => b.length - a.length)
    .map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b',
  'g',
);
const authoredSpan = /```[\s\S]*?```|`[^`]+`|!?\[[^\]]*\]\([^)]*\)|https?:\/\/[^\s<)]+/g;

export function linkifyReleaseNotes(markdown: string): string {
  const linkify = (text: string) => text
    .replace(/^([ \t]*-[ \t]+)@([A-Za-z\d](?:[A-Za-z\d-]{0,37}[A-Za-z\d])?)[ \t]*$/gm,
      '$1[@$2](https://github.com/$2)')
    .replace(/(?<!\[)#(\d+)/g, `[#$1](${repo}/pull/$1)`)
    .replace(components, name => `[${name}](#/components#${componentSection(name.replace(/^XDS/, ''))})`);

  let result = '';
  let cursor = 0;
  for (const match of markdown.matchAll(authoredSpan)) {
    result += linkify(markdown.slice(cursor, match.index)) + match[0];
    cursor = match.index + match[0].length;
  }
  return result + linkify(markdown.slice(cursor));
}
