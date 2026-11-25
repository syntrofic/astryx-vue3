import releases from './changelog.generated.json';

export const CHANGELOG_PACKAGES = releases;
export const DEFAULT_CHANGELOG = 'core';
export const releaseSection = (version: string) => version.toLowerCase().replace(/[^a-z0-9]+/g, '-');

export function changelogPath(slug: string = DEFAULT_CHANGELOG, page = 1, section?: string): string {
  const path = page > 1 ? `/changelog/${slug}/${page}`
    : slug === DEFAULT_CHANGELOG ? '/changelog' : `/changelog/${slug}`;
  return section ? `${path}#${encodeURIComponent(section)}` : path;
}
