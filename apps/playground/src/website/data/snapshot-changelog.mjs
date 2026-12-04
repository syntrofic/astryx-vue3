// Snapshot pinned upstream package changelogs using the docsite's pagination contract.
// Release notes © Meta Platforms, Inc. and affiliates, MIT (LICENSES/Astryx-MIT.txt).
import {mkdir, readFile, readdir, unlink, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  CHANGELOG_REVISION,
  CHANGELOG_ROOT,
  writeGeneratedJson,
} from './snapshot-upstream.mjs';

const repository = 'https://github.com/meta/astryx';
const output = fileURLToPath(new URL('./changelog/', import.meta.url));
const RELEASES_PER_PAGE = 5;
const DEFAULT_PACKAGE = '@astryxdesign/core';
const CLI_PACKAGE = '@astryxdesign/cli';
const RELEASE_SEPARATOR = '\n\n---\n\n';
const RELEASE_HEADING = /^#\s+\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

// Official production docs (astryx.atmeta.com) list only non-canary, non-theme
// packages that have a changelog. charts and lab are canaryOnly and 404 on the
// official changelog tabs. Input order is the upstream packageText order
// (alphabetical); upstream then pins core first and cli second with a stable sort.
const PACKAGE_SLUGS = ['cli', 'core', 'richtext'];

function stripTitle(markdown) {
  return markdown.replace(/^#\s+.+\n+/, '');
}

/** Exact upstream changelogPages.ts splitReleases(). */
function splitReleases(content) {
  const releases = [];
  for (const line of stripTitle(content).split('\n')) {
    if (RELEASE_HEADING.test(line.trimEnd()) || releases.length === 0) {
      releases.push([]);
    }
    releases[releases.length - 1]?.push(line);
  }
  return releases
    .map(lines =>
      lines
        .join('\n')
        .replace(/\n+---\s*$/, '')
        .trim(),
    )
    .filter(release => release !== '');
}

function packagePriority(pkg) {
  if (pkg === DEFAULT_PACKAGE) return 0;
  if (pkg === CLI_PACKAGE) return 1;
  return 2;
}

function packageSlug(name) {
  return name.replace(/^@[^/]+\//, '');
}

function changelogPagePath(slug, page, defaultSlug) {
  if (page > 1) return `/changelog/${slug}/${page}`;
  return slug === defaultSlug ? '/changelog' : `/changelog/${slug}`;
}

const entries = [];
for (const slug of PACKAGE_SLUGS) {
  const packagePath = `packages/${slug}`;
  const changelogPath = join(CHANGELOG_ROOT, `${slug}.md`);
  const content = (await readFile(changelogPath, 'utf-8')).replace(/\r\n?/g, '\n');
  entries.push({
    slug,
    pkg: `@astryxdesign/${slug}`,
    packagePath,
    content,
  });
}

const displayed = entries
  .filter(entry => !entry.pkg.startsWith('@astryxdesign/theme-'))
  .sort((a, b) => packagePriority(a.pkg) - packagePriority(b.pkg));
const defaultSlug = packageSlug(
  (displayed.find(entry => entry.pkg === DEFAULT_PACKAGE) ?? displayed[0])?.pkg ?? '',
);

await mkdir(output, {recursive: true});
for (const file of await readdir(output)) {
  if (/^[a-z]+-\d+\.json$/.test(file)) await unlink(join(output, file));
}

const packages = [];
for (const entry of displayed) {
  const slug = packageSlug(entry.pkg);
  const releaseTexts = splitReleases(entry.content);
  if (releaseTexts.length === 0) throw new Error(`No releases in the ${slug} changelog`);
  const pageCount = Math.max(1, Math.ceil(releaseTexts.length / RELEASES_PER_PAGE));
  const releases = releaseTexts.map((text, index) => {
    const version = /^#\s+(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\s*$/.exec(text.split('\n', 1)[0])?.[1];
    if (!version) throw new Error(`Release ${index + 1} in ${slug} does not start with a version heading`);
    return {
      version,
      page: Math.floor(index / RELEASES_PER_PAGE) + 1,
      // `body` is the exact upstream release string, including its level-one
      // version heading. Pages join five of these with upstream's separator.
      body: text,
      categories: [...new Set(Array.from(text.matchAll(/^#### (.+)$/gm), match => match[1]))],
    };
  });

  for (let page = 1; page <= pageCount; page += 1) {
    const pageReleases = releases.slice((page - 1) * RELEASES_PER_PAGE, page * RELEASES_PER_PAGE);
    await writeFile(join(output, `${slug}-${page}.json`), `${JSON.stringify(pageReleases)}\n`);
  }

  packages.push({
    slug,
    name: entry.pkg,
    href: changelogPagePath(slug, 1, defaultSlug),
    pageCount,
    releaseCount: releases.length,
    source: `${repository}/blob/${CHANGELOG_REVISION}/${entry.packagePath}/CHANGELOG.md`,
    releases: releases.map(({version, page, categories}) => ({version, page, categories})),
  });
}

await writeGeneratedJson('changelog.generated.json', packages);

console.log(`changelog registry: ${packages.length} packages (${packages.map(pkg => pkg.slug).join(', ')})`);
for (const pkg of packages) {
  console.log(`  ${pkg.slug}: ${pkg.releaseCount} releases, ${pkg.pageCount} pages of ${RELEASES_PER_PAGE}`);
}
