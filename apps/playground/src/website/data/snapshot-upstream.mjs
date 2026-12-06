// Shared pinned-upstream access for the website content snapshots.
// Astryx source excerpts © Meta Platforms, Inc. and affiliates (MIT).
import {writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export const UPSTREAM_REVISION = 'cb7f3988b6e1b49e2b9aa4baad81bf7626568099';
export const UPSTREAM_ROOT = process.env.ASTRYX_UPSTREAM_ROOT
  ? resolve(process.env.ASTRYX_UPSTREAM_ROOT)
  : '/tmp/astryx-src-cb7f398';

// Changelog bodies on the live official docs site (astryx.atmeta.com) track the
// Docs/components/packages track the same v0.7.19 bump as the live official site.
// Changelog snapshots share this revision (CHANGELOG_REVISION kept for callers).
export const CHANGELOG_REVISION = 'cb7f3988b6e1b49e2b9aa4baad81bf7626568099';
export const CHANGELOG_ROOT = process.env.ASTRYX_CHANGELOG_ROOT
  ? resolve(process.env.ASTRYX_CHANGELOG_ROOT)
  : '/tmp/astryx-src-cb7f398';

export function upstreamPath(...parts) {
  return join(UPSTREAM_ROOT, ...parts);
}

export function importFile(path) {
  return import(pathToFileURL(path).href);
}

/** Sanitize a doc object for JSON serialization (strip functions, symbols, etc.). */
export function sanitizeForJson(value) {
  return JSON.parse(JSON.stringify(value, (_key, item) => {
    if (typeof item === 'function' || typeof item === 'symbol') return undefined;
    return item;
  }));
}

export async function writeGeneratedJson(filename, value) {
  await writeFile(new URL(`./${filename}`, import.meta.url), `${JSON.stringify(value, null, 2)}\n`);
}

/** Themes' icon registries hold React elements; the serializable registry keeps their names separately. */
export function withoutIcons(theme) {
  const {icons: _icons, ...serializable} = theme ?? {};
  return sanitizeForJson(serializable);
}
